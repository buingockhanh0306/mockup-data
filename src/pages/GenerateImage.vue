<template>
  <Title
    text="Generate Image"
    subtitle="Create a placeholder image with exact dimensions and file size."
  />

  <div class="image-layout">
    <section class="panel settings">
      <h2 class="panel-title mb-3">Settings</h2>
      <div class="field-grid">
        <div>
          <label class="field-label" for="image-width">Width (px)</label>
          <BFormInput
            id="image-width"
            v-model="width"
            inputmode="numeric"
            @keypress="onlyNumber"
          />
        </div>
        <div>
          <label class="field-label" for="image-height">Height (px)</label>
          <BFormInput
            id="image-height"
            v-model="height"
            inputmode="numeric"
            @keypress="onlyNumber"
          />
        </div>
      </div>

      <div class="mt-3">
        <label class="field-label" for="image-size">File size (optional)</label>
        <div class="input-group">
          <BFormInput
            id="image-size"
            v-model="fileSize"
            placeholder="Auto"
            inputmode="decimal"
            @keypress="onlyDecimal"
          />
          <BFormSelect v-model="sizeUnit" :options="unitOptions" class="unit" />
        </div>
      </div>

      <div class="mt-3">
        <label class="field-label" for="image-format">Format</label>
        <BFormSelect id="image-format" v-model="format" :options="formatOptions" />
      </div>

      <BButton
        variant="primary"
        class="w-100 mt-4"
        :disabled="!canGenerate || isGenerating"
        @click="handleGenerate"
      >
        <span
          v-if="isGenerating"
          class="spinner-border spinner-border-sm"
          aria-hidden="true"
        ></span>
        <i v-else class="bi bi-stars"></i>
        {{ isGenerating ? "Generating..." : "Generate" }}
      </BButton>

      <div v-if="errorMessage" class="error-box mt-3">
        <i class="bi bi-exclamation-circle"></i>
        {{ errorMessage }}
      </div>
    </section>

    <section class="panel preview-panel">
      <div class="panel-header">
        <h2 class="panel-title">Preview</h2>
        <div v-if="result" class="d-flex align-items-center gap-2 flex-wrap">
          <span class="meta-chip">
            <i class="bi bi-aspect-ratio"></i>
            {{ result.width }} × {{ result.height }}
          </span>
          <span class="meta-chip" :title="`${result.bytes} bytes`">
            <i class="bi bi-hdd"></i>
            {{ formatBytes(result.bytes) }}
          </span>
          <BButton size="sm" variant="primary" @click="handleDownload">
            <i class="bi bi-download"></i>
            Download
          </BButton>
        </div>
      </div>
      <div class="preview-stage">
        <img
          v-if="imageUrl"
          :src="imageUrl"
          alt="Generated image"
          class="preview"
        />
        <div v-else class="empty-state">
          <i class="bi bi-image"></i>
          <p>Set the options and click Generate to see the image here.</p>
        </div>
      </div>
      <p v-if="result" class="byte-count">
        Exact size: {{ result.bytes.toLocaleString() }} bytes
      </p>
    </section>
  </div>
</template>
<script setup>
import { computed, onBeforeUnmount, ref } from "vue";
import Title from "@/components/Title.vue";
import {
  JPEG_PAD_OVERHEAD,
  PNG_PAD_OVERHEAD,
  formatBytes,
  padImage,
} from "@/utils/image";

const MAX_DIMENSION = 8000;
const MAX_FILE_SIZE = 100 * 1024 * 1024;
const JPEG_QUALITIES = [0.92, 0.8, 0.6, 0.4, 0.2, 0.05];

const unitOptions = [
  { text: "KB", value: 1024 },
  { text: "MB", value: 1024 * 1024 },
];
const formatOptions = [
  { text: "PNG", value: "image/png" },
  { text: "JPEG", value: "image/jpeg" },
];

const width = ref("800");
const height = ref("600");
const fileSize = ref("");
const sizeUnit = ref(1024);
const format = ref("image/png");
const isGenerating = ref(false);
const errorMessage = ref("");
const imageUrl = ref("");
const result = ref(null);

const canGenerate = computed(() => Number(width.value) && Number(height.value));

const onlyNumber = (e) => {
  if (!/[0-9]/.test(e.key)) e.preventDefault();
};

const onlyDecimal = (e) => {
  if (!/[0-9.]/.test(e.key)) e.preventDefault();
};

// "rich" draws a gradient with a grid, "plain" a solid color that compresses
// much better, used when the target size is too small for the rich version.
const drawImage = (canvas, style, variant, sizeLabel) => {
  const ctx = canvas.getContext("2d");
  const { width: w, height: h } = canvas;

  if (style === "rich") {
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#4f46e5");
    gradient.addColorStop(1, "#06b6d4");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    const step = Math.max(20, Math.round(Math.min(w, h) / 10));
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  } else {
    ctx.fillStyle = "#4f46e5";
    ctx.fillRect(0, 0, w, h);
  }

  // A tiny color change per variant gives a slightly different encoded size.
  ctx.fillStyle = `rgb(255, 255, ${255 - variant})`;
  const fontSize = Math.max(10, Math.round(Math.min(w, h) / 8));
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold ${fontSize}px Inter, sans-serif`;
  ctx.fillText(`${w} × ${h}`, w / 2, h / 2 - fontSize * 0.45, w * 0.9);
  ctx.font = `${Math.round(fontSize * 0.6)}px Inter, sans-serif`;
  ctx.fillText(sizeLabel, w / 2, h / 2 + fontSize * 0.55, w * 0.9);
};

const encode = (canvas, mimeType, quality) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) return reject(new Error("Cannot encode image."));
        resolve(new Uint8Array(await blob.arrayBuffer()));
      },
      mimeType,
      quality
    );
  });

// Returns encoding attempts from the best looking to the smallest file.
const getAttempts = (mimeType) => {
  const attempts = [];
  for (let variant = 0; variant < 8; variant++) {
    if (mimeType === "image/png") {
      attempts.push({ style: "rich", variant }, { style: "plain", variant });
    } else {
      for (const quality of JPEG_QUALITIES) {
        attempts.push({ style: "rich", variant, quality });
      }
    }
  }
  return attempts;
};

const getOverhead = (mimeType) =>
  mimeType === "image/png" ? PNG_PAD_OVERHEAD : JPEG_PAD_OVERHEAD;

// Builds an image of exactly targetBytes with that size written on it.
// Returns null and the smallest encoded size when the target is too small.
const buildExactImage = async (canvas, targetBytes, mimeType) => {
  const overhead = getOverhead(mimeType);
  let smallest = Infinity;

  for (const { style, variant, quality } of getAttempts(mimeType)) {
    drawImage(canvas, style, variant, formatBytes(targetBytes));
    const bytes = await encode(canvas, mimeType, quality);
    smallest = Math.min(smallest, bytes.length);
    const extra = targetBytes - bytes.length;
    if (extra === 0 || extra >= overhead) {
      return { bytes: padImage(bytes, extra, mimeType), smallest };
    }
  }
  return { bytes: null, smallest };
};

const buildImage = async (w, h, targetBytes, mimeType) => {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;

  if (targetBytes) {
    const { bytes, smallest } = await buildExactImage(canvas, targetBytes, mimeType);
    if (bytes) return bytes;
    throw new Error(
      `The smallest file for ${w} × ${h} is about ${formatBytes(smallest)}. ` +
        "Please enter a bigger file size or smaller dimensions."
    );
  }

  // No target: the size label changes the encoded size, so start from a draft
  // and grow the target until the image fits the size written on it.
  drawImage(canvas, "rich", 0, "");
  let target = (await encode(canvas, mimeType, JPEG_QUALITIES[0])).length;
  for (let i = 0; i < 10; i++) {
    const { bytes, smallest } = await buildExactImage(canvas, target, mimeType);
    if (bytes) return bytes;
    target = smallest + getOverhead(mimeType);
  }
  throw new Error("Cannot generate the image. Please try again.");
};

const setImage = (bytes, w, h) => {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value);
  imageUrl.value = URL.createObjectURL(new Blob([bytes], { type: format.value }));
  result.value = { width: w, height: h, bytes: bytes.length };
};

const handleGenerate = async () => {
  const w = Number(width.value);
  const h = Number(height.value);
  const targetBytes = fileSize.value
    ? Math.round(Number(fileSize.value) * sizeUnit.value)
    : 0;

  errorMessage.value = "";
  if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
    errorMessage.value = `Width and height must be at most ${MAX_DIMENSION}px.`;
    return;
  }
  if (Number.isNaN(targetBytes) || targetBytes > MAX_FILE_SIZE) {
    errorMessage.value = `File size must be a number up to ${formatBytes(MAX_FILE_SIZE)}.`;
    return;
  }

  isGenerating.value = true;
  try {
    const bytes = await buildImage(w, h, targetBytes, format.value);
    setImage(bytes, w, h);
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    isGenerating.value = false;
  }
};

const handleDownload = () => {
  const extension = format.value === "image/png" ? "png" : "jpg";
  const link = document.createElement("a");
  link.href = imageUrl.value;
  link.download = `image_${result.value.width}x${result.value.height}_${result.value.bytes}B.${extension}`;
  link.click();
};

onBeforeUnmount(() => {
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value);
});
</script>
<style scoped>
.image-layout {
  display: grid;
  grid-template-columns: 340px minmax(0, 1fr);
  gap: 1.5rem;
  align-items: start;
}

.field-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.unit {
  max-width: 90px;
}

.error-box {
  display: flex;
  gap: 0.5rem;
  padding: 0.625rem 0.75rem;
  border-radius: 8px;
  background: #fef2f2;
  color: var(--danger);
  font-size: 0.875rem;
}

.meta-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.25rem 0.625rem;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 0.8125rem;
  font-weight: 600;
}

.preview-stage {
  display: grid;
  place-items: center;
  min-height: 420px;
  padding: 1.5rem;
  border: 1px dashed var(--border);
  border-radius: 10px;
  background-color: var(--surface-muted);
  background-image: linear-gradient(45deg, #eef0f5 25%, transparent 25%),
    linear-gradient(-45deg, #eef0f5 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #eef0f5 75%),
    linear-gradient(-45deg, transparent 75%, #eef0f5 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0;
}

.preview {
  max-width: 100%;
  max-height: 65vh;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(16, 24, 40, 0.12);
}

.empty-state {
  text-align: center;
  color: var(--text-muted);
}
.empty-state i {
  font-size: 2.5rem;
  opacity: 0.5;
}
.empty-state p {
  margin: 0.5rem 0 0;
  font-size: 0.875rem;
}

.byte-count {
  margin: 0.75rem 0 0;
  font-size: 0.8125rem;
  color: var(--text-muted);
  text-align: right;
}

@media (max-width: 991px) {
  .image-layout {
    grid-template-columns: 1fr;
  }
  .preview-stage {
    min-height: 260px;
  }
}
</style>

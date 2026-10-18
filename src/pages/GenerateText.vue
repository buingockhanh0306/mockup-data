<template>
  <Title
    text="Generate Text"
    subtitle="Create sample text with an exact length, mixing in icons and symbols if needed."
  />

  <section class="panel mb-4">
    <div class="options-row">
      <div class="length-field">
        <label class="field-label" for="text-length">Length</label>
        <BFormInput
          id="text-length"
          v-model="inputLength"
          placeholder="e.g. 255"
          inputmode="numeric"
          @keypress="onlyNumber"
          @keyup.enter="canGenerate && handleGenerateText()"
        />
      </div>
      <div>
        <span class="field-label">Include</span>
        <div class="chip-group">
          <label
            v-for="option in typeOptions"
            :key="option.value"
            class="chip"
            :class="{ 'chip-active': selectedTypes.includes(option.value) }"
          >
            <input
              v-model="selectedTypes"
              type="checkbox"
              class="visually-hidden"
              :value="option.value"
            />
            <i :class="option.icon"></i>
            {{ option.text }}
          </label>
        </div>
      </div>
      <BButton
        variant="primary"
        class="generate-btn"
        :disabled="!canGenerate"
        @click="handleGenerateText"
      >
        <i class="bi bi-stars"></i>
        Generate
      </BButton>
    </div>
    <small v-if="!selectedTypes.length" class="d-block text-danger mt-2"
      >Select at least one type.</small
    >
  </section>

  <section class="panel">
    <div class="panel-header">
      <h2 class="panel-title">Result</h2>
      <div class="d-flex gap-2">
        <BButton size="sm" variant="outline-secondary" @click="handleClear">
          <i class="bi bi-trash3"></i>
          Clear
        </BButton>
        <BButton
          size="sm"
          variant="outline-primary"
          :disabled="!generatedText"
          @click="handleCopy"
        >
          <i :class="isCopied ? 'bi bi-check2' : 'bi bi-clipboard'"></i>
          {{ isCopied ? "Copied" : "Copy" }}
        </BButton>
      </div>
    </div>
    <BFormTextarea
      v-model="generatedText"
      class="result-textarea"
      placeholder="Generated text appears here. You can also type or paste text to count it."
      @input="isShowWarning = false"
      @blur="handleBlurTextarea"
      rows="14"
    />
    <transition name="slide-down">
      <div v-if="isShowWarning" class="warning-box mt-3">
        <i class="bi bi-exclamation-triangle"></i>
        There is a space at the beginning or end of the text.
      </div>
    </transition>
    <div class="stat-grid mt-3">
      <div v-for="stat in stats" :key="stat.label" class="stat">
        <span class="stat-label">{{ stat.label }}</span>
        <span class="stat-value">{{ stat.value }}</span>
      </div>
    </div>
  </section>
</template>
<script setup>
import { computed, ref } from "vue";
import Title from "@/components/Title.vue";
import { copyText } from "@/utils/clipboard";

const generatedText = ref("");
const inputLength = ref(null);
const isShowWarning = ref(false);
const lorem =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. ";

const typeOptions = [
  { text: "Text", value: "text", icon: "bi bi-fonts" },
  { text: "Icon", value: "icon", icon: "bi bi-emoji-smile" },
  { text: "Symbol", value: "symbol", icon: "bi bi-hash" },
];
const selectedTypes = ref(["text"]);
const isCopied = ref(false);

const canGenerate = computed(
  () => Number(inputLength.value) > 0 && selectedTypes.value.length > 0
);

// Every icon is 2 UTF-16 characters long, so N icons always count as 2N characters.
const icons = [
  ..."😀😁😂🤣😃😄😅😆😉😊😋😎😍😘🥰🤔🤩🥳😴😭😡👍👎👏🙏💪🔥🌙🎉🎁🚀🌟🌈🍕🍔🍟🍩🍎🐶🐱🦊🐼🐸🌸🌻🍀💯💡📌📎🎈🐢🦋🎵💖",
];
const symbols = [
  ..."!@#$%^&*()_+-=[]{}|;:'\",.<>/?~`§©®™°±×÷€£¥•¶∞≈≠≤≥←→↑↓★☆♠♣♥♦✓✗",
];
// Share of characters taken from the text when text is mixed with icons/symbols.
const TEXT_RATIO = 0.7;

const randomItem = (list) => list[Math.floor(Math.random() * list.length)];

const countTextLength = computed(() => {
  return generatedText.value.length;
});

const countWords = computed(() => {
  const words = generatedText.value.trim().replaceAll(/\s+/g, " ").split(" ");
  if (words.length === 1 && words[0] === "") return 0;
  return words.length;
});

const countSentences = computed(() => {
  const cleanedText = generatedText.value.trim().replace(/\s+/g, " ");
  const sentences = cleanedText.split(/(?<=[.!?])\s+/);
  return sentences.filter((s) => s.length > 0).length;
});

const countParagraphs = computed(() => {
  const paragraphs = generatedText.value
    .split(/\n+/)
    .filter((p) => p.trim().length > 0);
  return paragraphs.length;
});

const countSpaces = computed(() => {
  return (generatedText.value.match(/ /g) || []).length;
});

const stats = computed(() => [
  { label: "Characters", value: countTextLength.value },
  { label: "Words", value: countWords.value },
  { label: "Sentences", value: countSentences.value },
  { label: "Paragraphs", value: countParagraphs.value },
  { label: "Spaces", value: countSpaces.value },
]);

const onlyNumber = (e) => {
  if (!/[0-9]/.test(e.key)) e.preventDefault();
};

const handleBlurTextarea = () => {
  const hasSpace = /^\s|\s$/.test(generatedText.value);
  if (hasSpace) {
    isShowWarning.value = true;
  }
};

const handleClear = () => {
  generatedText.value = "";
  inputLength.value = null;
  isShowWarning.value = false;
};

const handleCopy = async () => {
  if (await copyText(generatedText.value)) {
    isCopied.value = true;
    setTimeout(() => (isCopied.value = false), 1500);
  }
};

const handleGenerateText = () => {
  const length = Number(inputLength.value);
  const hasText = selectedTypes.value.includes("text");
  const extras = selectedTypes.value.filter((type) => type !== "text");
  let result = "";
  let loremIndex = 0;

  // Length is the number of generated items: one text char, icon or symbol each.
  for (let i = 0; i < length; i++) {
    const useText =
      hasText && (!extras.length || Math.random() < TEXT_RATIO);
    if (useText) {
      result += lorem[loremIndex % lorem.length];
      loremIndex++;
    } else {
      const list = randomItem(extras) === "icon" ? icons : symbols;
      result += randomItem(list);
    }
  }

  generatedText.value = result;
};
</script>
<style scoped>
.options-row {
  display: flex;
  align-items: flex-end;
  gap: 1.25rem;
  flex-wrap: wrap;
}
.length-field {
  width: 160px;
}
.generate-btn {
  margin-left: auto;
  min-width: 140px;
}

.chip-group {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.375rem 0.875rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-muted);
  background: var(--surface);
  cursor: pointer;
  user-select: none;
  min-height: 38px;
  transition: all 0.15s ease;
}
.chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}
.chip:has(input:focus-visible) {
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.25);
}
.chip-active {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary);
}

.result-textarea {
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 0.9375rem;
  background: var(--surface-muted);
  resize: vertical;
}

.warning-box {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 8px;
  background: var(--warning-soft);
  color: var(--warning);
  font-size: 0.875rem;
  font-weight: 500;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 0.75rem;
}
.stat {
  display: flex;
  flex-direction: column;
  padding: 0.75rem 1rem;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--surface-muted);
}
.stat-label {
  font-size: 0.8125rem;
  color: var(--text-muted);
}
.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 575px) {
  .length-field,
  .generate-btn {
    width: 100%;
    margin-left: 0;
  }
}
</style>

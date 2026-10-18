// Helpers to build an image file with an exact byte size by padding it with
// metadata that image viewers ignore (a private PNG chunk or JPEG comments).

export const PNG_PAD_OVERHEAD = 12; // length + type + CRC of an empty chunk
export const JPEG_PAD_OVERHEAD = 4; // marker + length of an empty COM segment
const JPEG_COM_MAX_DATA = 65533;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes) => {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

// Inserts a private ancillary chunk ("paDd") before IEND so the PNG stays valid.
const padPng = (bytes, extra) => {
  const dataLength = extra - PNG_PAD_OVERHEAD;
  const iendStart = bytes.length - 12;
  const chunk = new Uint8Array(extra);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, dataLength);
  chunk.set([0x70, 0x61, 0x44, 0x64], 4); // "paDd"
  view.setUint32(8 + dataLength, crc32(chunk.subarray(4, 8 + dataLength)));

  const result = new Uint8Array(bytes.length + extra);
  result.set(bytes.subarray(0, iendStart), 0);
  result.set(chunk, iendStart);
  result.set(bytes.subarray(iendStart), iendStart + extra);
  return result;
};

// Inserts COM segments right after the SOI marker.
const padJpeg = (bytes, extra) => {
  const segments = [];
  let left = extra;
  while (left > 0) {
    let dataLength = Math.min(left - JPEG_PAD_OVERHEAD, JPEG_COM_MAX_DATA);
    // Keep enough bytes for the next segment's header.
    const rest = left - JPEG_PAD_OVERHEAD - dataLength;
    if (rest > 0 && rest < JPEG_PAD_OVERHEAD) dataLength -= JPEG_PAD_OVERHEAD;
    const segment = new Uint8Array(JPEG_PAD_OVERHEAD + dataLength);
    segment[0] = 0xff;
    segment[1] = 0xfe;
    new DataView(segment.buffer).setUint16(2, dataLength + 2);
    segments.push(segment);
    left -= segment.length;
  }

  const result = new Uint8Array(bytes.length + extra);
  result.set(bytes.subarray(0, 2), 0);
  let offset = 2;
  for (const segment of segments) {
    result.set(segment, offset);
    offset += segment.length;
  }
  result.set(bytes.subarray(2), offset);
  return result;
};

export const padImage = (bytes, extra, mimeType) => {
  if (extra === 0) return bytes;
  return mimeType === "image/png" ? padPng(bytes, extra) : padJpeg(bytes, extra);
};

export const formatBytes = (bytes) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

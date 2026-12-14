import fs from 'node:fs';
import sharp from 'sharp';

const [, , inFile, outFile, textureIndexArg] = process.argv;
if (!inFile || !outFile) {
  console.error('Uso: node scripts/recolor-glb.mjs <in.glb> <out.glb> [textureIndex=0]');
  process.exit(1);
}
const textureIndex = Number(textureIndexArg ?? 0);

const b = fs.readFileSync(inFile);
if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('No es un GLB');

const jsonLen = b.readUInt32LE(12);
const jsonStart = 20;
const gltf = JSON.parse(b.subarray(jsonStart, jsonStart + jsonLen).toString('utf8'));
const binStart = jsonStart + jsonLen;
const binLen = b.readUInt32LE(binStart);
const binData = b.subarray(binStart + 8, binStart + 8 + binLen);

const image = gltf.images[textureIndex];
if (!image) throw new Error('Imagen no encontrada');
const imageViewIndex = image.bufferView;
const imageView = gltf.bufferViews[imageViewIndex];
const imgStart = imageView.byteOffset || 0;
const imgData = binData.subarray(imgStart, imgStart + imageView.byteLength);

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

const { data, info } = await sharp(imgData).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

const BLUE_HUE = 228 / 360; // azul metálico (#3452ff ≈ 228°)
let changed = 0;

for (let i = 0; i < data.length; i += channels) {
  const r = data[i];
  const g = data[i + 1];
  const bl = data[i + 2];
  const max = Math.max(r, g, bl);
  const min = Math.min(r, g, bl);
  const s = max === 0 ? 0 : (max - min) / max;

  // Píxeles rojizos/rosados del cuerpo (r dominante y con saturación).
  if (r > 55 && r > g + 14 && r > bl + 14 && s > 0.14) {
    const [, sat, lum] = rgbToHsl(r, g, bl);
    const [nr, ng, nb] = hslToRgb(BLUE_HUE, Math.min(1, sat * 1.02), lum);
    data[i] = nr;
    data[i + 1] = ng;
    data[i + 2] = nb;
    changed++;
  }
}

const newPng = await sharp(data, { raw: { width, height, channels } }).png().toBuffer();
console.log(`Píxeles recoloreados: ${changed} (${width}x${height})`);

// Reconstruir el BIN reemplazando la textura y realineando bufferViews.
const chunks = [];
const newBufferViews = [];
let offset = 0;
for (let i = 0; i < gltf.bufferViews.length; i++) {
  const bv = gltf.bufferViews[i];
  let viewData;
  if (i === imageViewIndex) {
    viewData = newPng;
  } else {
    const start = bv.byteOffset || 0;
    viewData = binData.subarray(start, start + bv.byteLength);
  }
  const pad = (4 - (offset % 4)) % 4;
  if (pad) {
    chunks.push(Buffer.alloc(pad));
    offset += pad;
  }
  newBufferViews.push({ ...bv, byteOffset: offset, byteLength: viewData.length });
  chunks.push(viewData);
  offset += viewData.length;
}

const newBin = Buffer.concat(chunks);
gltf.bufferViews = newBufferViews;
gltf.buffers[0].byteLength = newBin.length;

const jsonRaw = Buffer.from(JSON.stringify(gltf), 'utf8');
const jsonPad = (4 - (jsonRaw.length % 4)) % 4;
const jsonBuf = Buffer.concat([jsonRaw, Buffer.alloc(jsonPad, 0x20)]);

const total = 12 + 8 + jsonBuf.length + 8 + newBin.length;
const out = Buffer.alloc(total);
out.writeUInt32LE(0x46546c67, 0);
out.writeUInt32LE(2, 4);
out.writeUInt32LE(total, 8);
out.writeUInt32LE(jsonBuf.length, 12);
out.writeUInt32LE(0x4e4f534a, 16);
jsonBuf.copy(out, 20);
const binHeader = 20 + jsonBuf.length;
out.writeUInt32LE(newBin.length, binHeader);
out.writeUInt32LE(0x004e4942, binHeader + 4);
newBin.copy(out, binHeader + 8);

fs.writeFileSync(outFile, out);
console.log(`GLB escrito: ${outFile} (${total} bytes)`);

import fs from 'node:fs';
import path from 'node:path';

const file = process.argv[2];
const outDir = process.argv[3] || 'tmp/textures';
const b = fs.readFileSync(file);

const jsonLen = b.readUInt32LE(12);
const jsonStart = 20;
const gltf = JSON.parse(b.subarray(jsonStart, jsonStart + jsonLen).toString('utf8'));

const binStart = jsonStart + jsonLen;
const binLen = b.readUInt32LE(binStart);
const binData = b.subarray(binStart + 8, binStart + 8 + binLen);

fs.mkdirSync(outDir, { recursive: true });

for (let i = 0; i < (gltf.images || []).length; i++) {
  const image = gltf.images[i];
  const bv = gltf.bufferViews[image.bufferView];
  const start = bv.byteOffset || 0;
  const data = binData.subarray(start, start + bv.byteLength);
  const ext = image.mimeType === 'image/jpeg' ? 'jpg' : 'png';
  const out = path.join(outDir, `tex-${i}.${ext}`);
  fs.writeFileSync(out, data);
  console.log(`${i}: ${out} (${bv.byteLength} bytes)`);
}

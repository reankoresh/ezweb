import fs from 'node:fs';

const [, , inFile, outFile] = process.argv;
if (!inFile || !outFile) {
  console.error('Uso: node scripts/make-inplace-welcome.mjs <in.glb> <out.glb>');
  process.exit(1);
}

const b = fs.readFileSync(inFile);
if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('No es un GLB');

const jsonLen = b.readUInt32LE(12);
const jsonStart = 20;
const json = JSON.parse(b.subarray(jsonStart, jsonStart + jsonLen).toString('utf8'));

const binStart = jsonStart + jsonLen;
const binLen = b.readUInt32LE(binStart);
if (b.readUInt32LE(binStart + 4) !== 0x004e4942) throw new Error('Chunk BIN no válido');
const binData = b.subarray(binStart + 8, binStart + 8 + binLen);

const rootIdx = json.nodes.findIndex((n) => n.name === 'Root_00');
if (rootIdx < 0) throw new Error('No se encontró Root_00');

const anim = (json.animations || []).find((a) => a.name === 'Character|WELCOME');
if (!anim) throw new Error('No se encontró Character|WELCOME');

const before = anim.channels.length;
anim.channels = anim.channels.filter(
  (ch) => !(ch.target.node === rootIdx && ch.target.path === 'translation'),
);
const after = anim.channels.length;

const jsonBufRaw = Buffer.from(JSON.stringify(json), 'utf8');
const jsonPad = (4 - (jsonBufRaw.length % 4)) % 4;
const jsonBuf = Buffer.concat([jsonBufRaw, Buffer.alloc(jsonPad, 0x20)]);

const total = 12 + 8 + jsonBuf.length + 8 + binData.length;
const out = Buffer.alloc(total);
out.writeUInt32LE(0x46546c67, 0);
out.writeUInt32LE(2, 4);
out.writeUInt32LE(total, 8);
out.writeUInt32LE(jsonBuf.length, 12);
out.writeUInt32LE(0x4e4f534a, 16);
jsonBuf.copy(out, 20);
const binHeader = 20 + jsonBuf.length;
out.writeUInt32LE(binData.length, binHeader);
out.writeUInt32LE(0x004e4942, binHeader + 4);
binData.copy(out, binHeader + 8);

fs.writeFileSync(outFile, out);
console.log(`WELCOME channels: ${before} -> ${after}`);

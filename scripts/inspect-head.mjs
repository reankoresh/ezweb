import fs from 'node:fs';

const b = fs.readFileSync(process.argv[2]);
const len = b.readUInt32LE(12);
const gltf = JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
const binStart = 20 + len;
const binData = b.subarray(binStart + 8, binStart + 8 + b.readUInt32LE(binStart));
const headIdx = gltf.nodes.findIndex((n) => n.name === 'Head_02');

function readAccessor(idx) {
  const acc = gltf.accessors[idx];
  const bv = gltf.bufferViews[acc.bufferView];
  const off = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[acc.type];
  const arr = [];
  for (let i = 0; i < acc.count; i++) {
    const v = [];
    for (let c = 0; c < comps; c++) v.push(binData.readFloatLE(off + (i * comps + c) * 4));
    arr.push(v);
  }
  return arr;
}

function qAngle(a, b) {
  const dot = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]);
  return (2 * Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;
}

console.log('Head_02 index:', headIdx);
for (const anim of gltf.animations || []) {
  const ch = anim.channels.find((c) => c.target.node === headIdx && c.target.path === 'rotation');
  if (!ch) {
    console.log(`- ${anim.name}: sin head rotation`);
    continue;
  }
  const s = anim.samplers[ch.sampler];
  const qs = readAccessor(s.output);
  let max = 0;
  for (let i = 1; i < qs.length; i++) max = Math.max(max, qAngle(qs[0], qs[i]));
  console.log(`- ${anim.name}: keys=${qs.length} maxHeadAngle=${max.toFixed(1)}deg`);
}

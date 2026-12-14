import fs from 'node:fs';

const file = process.argv[2];
const b = fs.readFileSync(file);
const jsonLen = b.readUInt32LE(12);
const gltf = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));

for (const anim of gltf.animations || []) {
  const rootCh = anim.channels.find(
    (c) => c.target.path === 'translation' && gltf.nodes[c.target.node]?.name === 'Root_00',
  );
  const dur = Math.max(...anim.samplers.map((s) => gltf.accessors[s.input]?.max?.[0] ?? 0));
  let root = 'sin Root_00 translation';
  if (rootCh) {
    const acc = gltf.accessors[anim.samplers[rootCh.sampler].output];
    root = JSON.stringify({ min: acc.min, max: acc.max });
  }
  console.log(`- ${anim.name} | dur=${dur}s | root=${root}`);
}

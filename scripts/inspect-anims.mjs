import fs from 'node:fs';

const b = fs.readFileSync(process.argv[2]);
const len = b.readUInt32LE(12);
const gltf = JSON.parse(b.subarray(20, 20 + len).toString('utf8'));

for (const anim of gltf.animations || []) {
  const targets = [
    ...new Set(anim.channels.map((c) => `${gltf.nodes[c.target.node]?.name}.${c.target.path}`)),
  ];
  console.log(`\n${anim.name}`);
  console.log(targets.join('\n  '));
}

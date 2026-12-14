import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Uso: node scripts/inspect-glb.mjs <archivo.glb>');
  process.exit(1);
}

const b = fs.readFileSync(file);
const jsonLen = b.readUInt32LE(12);
const gltf = JSON.parse(b.subarray(20, 20 + jsonLen).toString('utf8'));

console.log('animations:', (gltf.animations || []).map((a) => a.name));
for (const anim of gltf.animations || []) {
  const targets = new Set(
    anim.channels.map((c) => `${gltf.nodes[c.target.node]?.name}.${c.target.path}`),
  );
  const duration = Math.max(
    ...anim.samplers.map((s) => gltf.accessors[s.input]?.max?.[0] ?? 0),
  );
  console.log(`  "${anim.name}" duration (s):`, duration);
  console.log(`  "${anim.name}" targets:`, [...targets]);
  for (const ch of anim.channels) {
    if (ch.target.path !== 'translation') continue;
    const node = gltf.nodes[ch.target.node]?.name;
    const acc = gltf.accessors[anim.samplers[ch.sampler].output];
    if (acc?.min && acc?.max) {
      console.log(`    ${node} translation min/max:`, acc.min, acc.max);
    }
  }
}
console.log('materials:', (gltf.materials || []).map((m) => m.name));
console.log('meshes:', (gltf.meshes || []).map((m) => m.name));
console.log('nodes:', (gltf.nodes || []).map((n) => n.name));

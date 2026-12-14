import fs from 'node:fs';

const b = fs.readFileSync(process.argv[2]);
const len = b.readUInt32LE(12);
const gltf = JSON.parse(b.subarray(20, 20 + len).toString('utf8'));

console.log('materials:');
for (const m of gltf.materials || []) {
  const p = m.pbrMetallicRoughness || {};
  console.log(' -', m.name, {
    baseColorFactor: p.baseColorFactor,
    metallicFactor: p.metallicFactor,
    roughnessFactor: p.roughnessFactor,
    baseColorTexture: p.baseColorTexture?.index,
    emissiveFactor: m.emissiveFactor,
    emissiveTexture: m.emissiveTexture?.index,
  });
}

console.log('textures:', (gltf.textures || []).length);
console.log(
  'images:',
  (gltf.images || []).map((i) => ({
    name: i.name,
    mimeType: i.mimeType,
    uri: i.uri,
    bufferView: i.bufferView,
  })),
);

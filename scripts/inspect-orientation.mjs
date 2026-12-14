import fs from 'node:fs';

const b = fs.readFileSync(process.argv[2]);
const len = b.readUInt32LE(12);
const gltf = JSON.parse(b.subarray(20, 20 + len).toString('utf8'));

for (const name of ['Root_00', 'Body_01', 'Head_02', 'LeftEye', 'RightEye']) {
  const node = (gltf.nodes || []).find((n) => n.name === name);
  if (!node) {
    console.log(name, '-> no encontrado');
    continue;
  }
  console.log(name, 'translation:', node.translation, 'rotation:', node.rotation, 'scale:', node.scale);
}

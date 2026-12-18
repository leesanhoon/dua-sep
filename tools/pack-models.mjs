// Gộp mô hình 3D (assets-src/*.glb) thành game/models/*.glb gọn nhẹ.
// node tools/pack-models.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, quantize, resample, flatten, join, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
import path from 'path';

const SRC = new URL('../assets-src/', import.meta.url).pathname;
const OUT = new URL('../game/models/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

// chỉ giữ các động tác cần dùng
const KEEP_ANIM = { 'boss.glb': ['Man_Sitting', 'Man_Death'], 'man.glb': ['Man_Sitting'] };

let total = 0;
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.glb')).sort()) {
  const doc = await io.read(path.join(SRC, f));
  const root = doc.getRoot();
  const keep = KEEP_ANIM[f];
  for (const a of root.listAnimations()) {
    if (!keep || !keep.some(k => a.getName().endsWith(k))) a.dispose();
  }
  const ops = [dedup(), prune(), weld()];
  if (!root.listSkins().length) ops.push(flatten(), join());
  else ops.push(resample());
  // cây thông nhiều đa giác (5 cây/cụm) → giảm còn ~1/5 để mọc cả rừng vẫn nhẹ
  if (f === 'pines.glb') ops.push(simplify({ simplifier: MeshoptSimplifier, ratio: 0.18, error: 0.02 }));
  ops.push(quantize());
  await doc.transform(...ops);
  const out = path.join(OUT, f);
  await io.write(out, doc);
  const kb = fs.statSync(out).size / 1024; total += kb;
  console.log(f.padEnd(26), kb.toFixed(0) + ' KB', root.listAnimations().map(a => a.getName().split('|').pop()).join(',') || '');
}
console.log('total', total.toFixed(0), 'KB');

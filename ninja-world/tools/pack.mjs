// Makes the big model files small (mesh quantization and mesh compression). Run it again whenever one of them was built anew:
//   npm i meshoptimizer --prefix /tmp/enc && NODE_PATH=/tmp/enc/node_modules node tools/pack.mjs            packs what is not packed yet
//   ... node tools/pack.mjs --open                                                                            opens them again, for the Python tools in tools/clothes
// Fighters (ninja.glb, rival.glb): normals become whole numbers of 8 bits, weights 8, places on the picture 16, and positions are rounded to a sixteenth of a millimetre. Then everything is squeezed (EXT_meshopt_compression).
// Clothes (wardrobe.glb, regalia.glb, flesh.glb): already whole numbers, 20 bytes a point. Each piece is squeezed by itself without any loss (only the order of its points changes), so that the game opens only what is worn: z = [bytes of points, bytes of triangles].
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { MeshoptEncoder: E, MeshoptDecoder: D } = createRequire(import.meta.url)('meshoptimizer'); await E.ready; await D.ready;
const root = fileURLToPath(new URL('..', import.meta.url)), open = process.argv.includes('--open'), pad = (b, c = 0) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]);
const read = f => { const d = readFileSync(join(root, f)), l = d.readUInt32LE(12); return { js: JSON.parse(d.subarray(20, 20 + l)), bin: d.subarray(28 + l), size: d.length }; };
const write = (f, js, bin, more = []) => { js.buffers = [{ byteLength: bin.length }, ...more]; const j = pad(Buffer.from(JSON.stringify(js)), 32), b = pad(bin), h = Buffer.alloc(20), t = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + b.length, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(b.length, 0); t.write('BIN\0', 4); const out = Buffer.concat([h, j, t, b]); writeFileSync(join(root, f), out); return out.length; };

for (const f of ['wardrobe.glb', 'regalia.glb', 'flesh.glb']) {
  const { js, bin, size } = read(f), parts = []; let at = 0;
  for (const it of js.extras.items) {
    if (!!it.z === !open) { parts.length = 0; break; }
    let a, b; if (open) { a = new Uint8Array(it.v * 20); b = new Uint8Array(it.t * 6); D.decodeVertexBuffer(a, it.v, 20, bin.subarray(it.o, it.o + it.z[0])); const p = it.o + it.z[0]; D.decodeIndexBuffer(b, it.t * 3, 2, bin.subarray(p, p + it.z[1])); delete it.z; }
    else {
      // triangles that touch come one after the other, and their points in the order they are needed: smaller, and quicker to draw
      const p = it.o + it.v * 20, X = Uint32Array.from({ length: it.t * 3 }, (_, i) => bin.readUInt16LE(p + i * 2)), [to] = E.reorderMesh(X, true, true), P = new Uint8Array(it.v * 20); let more = 1 + to.reduce((m, x) => x === 0xffffffff ? m : Math.max(m, x), -1);
      for (let i = 0; i < it.v; i++) P.set(bin.subarray(it.o + i * 20, it.o + i * 20 + 20), (to[i] === 0xffffffff ? more++ : to[i]) * 20);
      a = E.encodeVertexBuffer(P, it.v, 20); b = E.encodeIndexBuffer(new Uint8Array(Uint16Array.from(X).buffer), it.t * 3, 2); it.z = [a.length, b.length]; }
    it.o = at; const x = pad(Buffer.concat([a, b])); parts.push(x); at += x.length;
  }
  if (parts.length) console.log(f, size, '->', write(f, js, Buffer.concat(parts)));
}

const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }, T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
if (!open) for (const f of ['ninja.glb', 'rival.glb']) {
  const { js, bin, size } = read(f); if (js.extensionsUsed?.includes('EXT_meshopt_compression')) continue;
  const role = new Map(), set = (i, r) => role.set(i, r); for (const m of js.meshes) for (const p of m.primitives) { set(p.indices, 'idx'); for (const k in p.attributes) set(p.attributes[k], k); for (const t of p.targets || []) for (const k in t) set(t[k], k); }
  for (const s of js.skins) set(s.inverseBindMatrices, 'bind'); for (const a of js.animations || []) for (const s of a.samplers) { set(s.input, 'time'); set(s.output, 'move'); }
  const get = a => { const v = js.bufferViews[a.bufferView], n = N[a.type], C = T[a.componentType], o = (v.byteOffset || 0) + (a.byteOffset || 0); const w = n * C.BYTES_PER_ELEMENT; if (v.byteStride && v.byteStride !== w) { const out = Buffer.alloc(a.count * w); for (let i = 0; i < a.count; i++) bin.copy(out, i * w, o + i * v.byteStride, o + i * v.byteStride + w); return new C(out.buffer, out.byteOffset, a.count * n); } return new C(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * n * C.BYTES_PER_ELEMENT)); };
  const groups = new Map(), views = [], chunks = []; let at = 0; const add = (b, v) => { views.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...v }); const p = pad(Buffer.from(b)); chunks.push(p); at += p.length; return views.length - 1; };
  js.accessors.forEach((a, i) => {
    let d = get(a), r = role.get(i) || 'other', stride = N[a.type] * d.BYTES_PER_ELEMENT; const n = a.count;
    if (r === 'POSITION') d = d.map(x => Math.round(x * 16384) / 16384);
    if (r === 'NORMAL') { const q = new Int8Array(n * 4); for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) q[k * 4 + j] = Math.round(Math.max(-1, Math.min(1, d[k * 3 + j])) * 127); d = q; a.componentType = 5120; a.normalized = true; stride = 4; delete a.min; delete a.max; }
    if (r === 'WEIGHTS_0') { const q = new Uint8Array(n * 4); for (let k = 0; k < n; k++) { let sum = 0, top = 0; for (let j = 0; j < 4; j++) { sum += q[k * 4 + j] = Math.round(d[k * 4 + j] * 255); if (d[k * 4 + j] > d[k * 4 + top]) top = j; } q[k * 4 + top] += 255 - sum; } d = q; a.componentType = 5121; a.normalized = true; stride = 4; delete a.min; delete a.max; }
    if (r === 'TEXCOORD_0' && d.every(x => x >= 0 && x <= 1)) { d = Uint16Array.from(d, x => Math.round(x * 65535)); a.componentType = 5123; a.normalized = true; stride = 4; delete a.min; delete a.max; }
    const mode = r === 'idx' ? 'TRIANGLES' : 'ATTRIBUTES'; if (mode === 'ATTRIBUTES' && stride % 4) throw new Error(r + stride);
    // what moves the bones shares one long list, or the names of thousands of short ones would be bigger than the numbers
    const key = r === 'time' || r === 'move' ? r + a.componentType + a.type : r + i; if (!groups.has(key)) groups.set(key, { mode, stride, list: [], count: 0, wide: a.componentType === 5120 }); const g = groups.get(key); g.list.push({ a, d }); if (g.count) a.byteOffset = g.count * stride; else delete a.byteOffset; g.count += n;
  });
  const old = js.bufferViews, pics = (js.images || []).map(m => [m, bin.subarray(old[m.bufferView].byteOffset || 0, (old[m.bufferView].byteOffset || 0) + old[m.bufferView].byteLength)]);
  let plain = 0; for (const g of groups.values()) {
    const all = Buffer.concat(g.list.map(l => Buffer.from(l.d.buffer, l.d.byteOffset, l.d.byteLength))), n = g.count, z = g.mode === 'TRIANGLES' ? E.encodeIndexBuffer(new Uint8Array(all), n, g.stride) : E.encodeVertexBuffer(new Uint8Array(all), n, g.stride);
    const v = add(z, {}); views[v] = { buffer: 1, byteOffset: plain, byteLength: all.length, ...(g.wide ? { byteStride: 4 } : {}), extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: views[v].byteOffset, byteLength: z.length, byteStride: g.stride, count: n, mode: g.mode } } }; plain += Math.ceil(all.length / 4) * 4; for (const l of g.list) l.a.bufferView = v;
  }
  for (const [m, b] of pics) m.bufferView = add(b, {}); js.bufferViews = views; const ext = ['EXT_meshopt_compression', 'KHR_mesh_quantization']; js.extensionsUsed = [...js.extensionsUsed || [], ...ext]; js.extensionsRequired = [...js.extensionsRequired || [], ...ext];
  // the second buffer only exists on paper: it says how big everything is once it is opened
  console.log(f, size, '->', write(f, js, Buffer.concat(chunks), [{ byteLength: plain, extensions: { EXT_meshopt_compression: { fallback: true } } }]));
}

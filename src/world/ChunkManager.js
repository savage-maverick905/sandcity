import * as THREE from 'three';
import { Batch } from './geo.js';
export const SIZE = 64;
const SEED = 7319;
function rng(x, z) {
  let s = (Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ SEED) >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export class ChunkManager {
  chunks = new Map(); queue = []; radius = 1;
  lights = { x: new THREE.MeshBasicMaterial(), z: new THREE.MeshBasicMaterial() };
  solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  constructor(scene) { this.scene = scene; }
  update(p) {
    const cx = Math.floor(p.x / SIZE), cz = Math.floor(p.z / SIZE), r = this.radius;
    for (const [k, c] of this.chunks) if (Math.abs(c.x - cx) > r || Math.abs(c.z - cz) > r) {
      this.scene.remove(c.group); c.group.children.forEach(m => m.geometry.dispose()); this.chunks.delete(k);
    }
    this.queue = [];
    for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++)
      if (!this.chunks.has(x + ',' + z)) this.queue.push([x, z]);
    this.queue.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz));
    if (this.queue.length) this.build(...this.queue[0]); // one per frame, no stalls
  }
  build(cx, cz) {
    const R = rng(cx, cz), b = new Batch(), lit = new Batch(), solids = [];
    const X = cx * SIZE, Z = cz * SIZE, pick = a => a[R() * a.length | 0];
    const solid = (x, z, w, d, h) => solids.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, h]);
    b.box(64, .2, 64, '#8d8a82', X + 32, -.1, Z + 32);
    b.box(14, .04, 64, '#33363d', X + 7, .02, Z + 32).box(50, .04, 14, '#33363d', X + 39, .02, Z + 7);
    for (let i = 18; i < 62; i += 7) b.box(.25, .02, 3, '#f2c14e', X + 7, .05, Z + i).box(3, .02, .25, '#f2c14e', X + i, .05, Z + 7);
    for (let i = 2; i < 13; i += 2) b.box(1, .02, 3, '#eee', X + i, .05, Z + 16);
    const lamp = (x, z) => { b.cyl(.1, .14, 5, '#242a33', x, 2.5, z).box(.9, .15, .4, '#242a33', x, 5, z); lit.box(.6, .1, .3, '#ffd98a', x, 4.88, z); solid(x, z, .3, .3, 5); };
    const tree = (x, z) => { b.cyl(.15, .25, 2.2, '#6b4a32', x, 1.1, z, 6).add(new THREE.IcosahedronGeometry(1.5, 0), pick(['#3f8f55', '#5aa34a', '#2f7a5c']), x, 3, z); solid(x, z, .5, .5, 4); };
    for (let i = 22; i < 64; i += 18) { lamp(X + 15, Z + i); lamp(X + i, Z + 15); tree(X + 15, Z + i + 8); }
    const park = R() < .15 && (cx || cz);
    if (park) {
      b.box(44, .08, 44, '#6f9e4c', X + 39, .04, Z + 39);
      for (let i = 0; i < 14; i++) tree(X + 20 + R() * 38, Z + 20 + R() * 38);
    } else for (const ox of [28, 50]) for (const oz of [28, 50]) {
      const x = X + ox, z = Z + oz, floors = 2 + (R() * (R() < .2 ? 10 : 4) | 0), h = floors * 3.2, w = 15 + R() * 3;
      const wall = pick(['#c8674f', '#d9b08c', '#6d8fa6', '#e3d5bd', '#8c6f8f', '#4f7c74']), trim = '#efe6d2';
      b.box(w, h, w, wall, x, h / 2, z).box(w + .6, .4, w + .6, trim, x, h + .2, z).box(3, 1.2, 2, '#9aa0a6', x + 3, h + 1, z - 2);
      solid(x, z, w, w, h);
      for (const s of [-1, 1]) {
        const e = s * (w / 2 + .06);
        for (let f = 1; f < floors; f++) {
          for (let i = -w / 2 + 2; i < w / 2 - 1; i += 3.2) {
            const glass = R() < .4 ? lit : b, col = glass === lit ? '#ffd27a' : '#2b4666';
            glass.box(1.5, 1.7, .1, col, x + i, f * 3.2 + 1.6, z + e).box(.1, 1.7, 1.5, col, x + e, f * 3.2 + 1.6, z + i);
          }
          if (f % 2) b.box(w * .6, .2, .9, trim, x, f * 3.2 + .5, z + e + s * .4).box(w * .6, .7, .08, '#242a33', x, f * 3.2 + .9, z + e + s * .85);
        }
        b.box(w - 2, 2.2, .1, '#1d2b3d', x, 1.2, z + e).box(1.6, 2.4, .15, '#5a3b2a', x, 1.2, z + e + s * .03)
          .box(w - 1, .25, 1.4, pick(['#d1495b', '#e9a020', '#0f7c66']), x, 2.7, z + e + s * .6);
        lit.box(5, .6, .15, pick(['#ff5d8f', '#48e0d0', '#ffb347']), x, 3.2, z + e);
      }
    }
    b.cyl(.1, .1, 4, '#242a33', X + 14.6, 2, Z + 14.6);
    const sx = new Batch().box(.2, .5, .5, '#fff', X + 14.4, 4.2, Z + 14.6).mesh(this.lights.x), sz = new Batch().box(.5, .5, .2, '#fff', X + 14.6, 4.2, Z + 14.4).mesh(this.lights.z);
    const group = new THREE.Group(); group.add(b.mesh(this.solid), lit.mesh(this.glow), sx, sz); this.scene.add(group);
    this.chunks.set(cx + ',' + cz, { x: cx, z: cz, group, solids });
  }
  // Pushes a circle out of nearby solids. Returns true on contact.
  collide(p, r) {
    let hit = false;
    for (const c of this.chunks.values()) for (const [a, b, d, e, h] of c.solids) {
      if (p.y > h) continue;
      const nx = Math.max(a, Math.min(p.x, b)), nz = Math.max(d, Math.min(p.z, e));
      let dx = p.x - nx, dz = p.z - nz, l = Math.hypot(dx, dz);
      if (l >= r) continue;
      hit = true;
      if (l > 1e-4) { p.x = nx + dx / l * r; p.z = nz + dz / l * r; }
      else p.x = p.x - a < b - p.x ? a - r : b + r;
    }
    return hit;
  }
}

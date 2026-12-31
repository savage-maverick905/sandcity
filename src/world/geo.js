import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Collects coloured shapes, then merges them into one mesh (one draw call).
export class Batch {
  parts = [];
  add(g, color, x = 0, y = 0, z = 0) {
    const n = g.index ? g.toNonIndexed() : g;
    n.deleteAttribute('uv'); n.translate(x, y, z);
    const c = new THREE.Color(color), a = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    n.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(n); return this;
  }
  box(w, h, d, color, x, y, z) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z); }
  cyl(rt, rb, h, color, x, y, z, s = 8) { return this.add(new THREE.CylinderGeometry(rt, rb, h, s), color, x, y, z); }
  mesh(material) {
    const g = mergeGeometries(this.parts); this.parts.forEach(p => p.dispose()); this.parts = [];
    return new THREE.Mesh(g, material);
  }
}

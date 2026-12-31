import * as THREE from 'three';
const TYPES = [['Clear', 1, 0, 0], ['Cloudy', .9, .5, 0], ['Rain', .75, .8, 1], ['Fog', .55, .6, 0]]; // name, view, grey, rain
export class Weather {
  i = 0; timer = 90; view = 1; grey = 0; wet = 0; base = 110;
  constructor(scene) {
    this.scene = scene;
    const a = new Float32Array(400 * 6);
    for (let i = 0; i < a.length; i += 6) { const x = Math.random() * 40 - 20, y = Math.random() * 20, z = Math.random() * 40 - 20; a.set([x, y, z, x, y + .6, z], i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#bcd4ee', transparent: true, opacity: .5 }));
    this.rain.frustumCulled = false; scene.add(this.rain);
  }
  get name() { return TYPES[this.i][0]; }
  update(dt, camera, sun) {
    if ((this.timer -= dt) <= 0) { this.i = (this.i + 1 + (Math.random() * 3 | 0)) % 4; this.timer = 60 + Math.random() * 60; }
    const [, view, grey, rain] = TYPES[this.i], k = Math.min(1, dt * .3);
    this.view += (view - this.view) * k; this.grey += (grey - this.grey) * k; this.wet += (rain - this.wet) * k;
    const c = this.scene.background, l = (c.r + c.g + c.b) / 3;
    c.lerp(new THREE.Color(l, l, l), this.grey); this.scene.fog.color.copy(c);
    this.scene.fog.far = this.base * this.view; this.scene.fog.near = this.scene.fog.far * .35;
    sun.intensity *= 1 - this.grey * .7;
    this.rain.visible = this.wet > .1;
    if (!this.rain.visible) return;
    const p = this.rain.geometry.attributes.position, a = p.array;
    for (let i = 1; i < a.length; i += 6) { let y = a[i] - 22 * dt; if (y < 0) y += 20; a[i] = y; a[i + 3] = y + .6; }
    p.needsUpdate = true;
    this.rain.position.set(camera.position.x, camera.position.y - 10, camera.position.z);
  }
}

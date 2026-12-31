import * as THREE from 'three';
const GUNS = [
  { name: 'Fists' },
  { name: 'Spark pistol', clip: 12, rate: .35, range: 35, cone: .09 },
  { name: 'Boom shotgun', clip: 6, rate: .9, range: 14, cone: .3, spread: true },
  { name: 'Pulse rifle', clip: 30, rate: .12, range: 55, cone: .07 }
];
const CANNON = { rate: 1.5, range: 70, cone: .08, blast: 7 };
export class Weapons {
  i = 0; ammo = GUNS.map(g => g.clip); wait = 0; reload = 0; fx = 0;
  constructor(scene) {
    const mat = new THREE.MeshBasicMaterial({ color: '#ffb13d', transparent: true, opacity: .85 });
    this.boom = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat);
    this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#fff2a8' }));
    this.line.frustumCulled = false; this.boom.visible = this.line.visible = false; scene.add(this.boom, this.line);
  }
  swap() { this.i = (this.i + 1) % GUNS.length; this.reload = 0; }
  get label() { const g = GUNS[this.i]; return !this.i ? g.name : `${g.name} ${this.reload > 0 ? 'reloading' : this.ammo[this.i] + '/' + g.clip}`; }
  tick(dt) {
    this.wait -= dt;
    if ((this.fx -= dt) <= 0) this.boom.visible = this.line.visible = false;
    if (this.reload > 0 && (this.reload -= dt) <= 0) this.ammo[this.i] = GUNS[this.i].clip;
  }
  // Returns true when a shot was fired.
  fire(from, yaw, cannon, world, targets, onHit) {
    const g = cannon ? CANNON : GUNS[this.i];
    if (this.wait > 0 || (!cannon && this.reload > 0)) return false;
    this.wait = g.rate;
    if (!cannon && --this.ammo[this.i] <= 0) this.reload = 1.4;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let reach = cannon ? 4 : 1;
    const p = from.clone();
    for (; reach < g.range; reach += 1) { p.set(from.x + fx * reach, from.y, from.z + fz * reach); if (world.collide(p, .2)) break; }
    let hits = targets.filter(n => {
      const dx = n.root.position.x - from.x, dz = n.root.position.z - from.z, d = Math.hypot(dx, dz);
      return !(n.down > 0) && d < reach && Math.acos(Math.min(1, (dx * fx + dz * fz) / (d || 1))) < g.cone;
    }).sort((a, b) => a.root.position.distanceTo(from) - b.root.position.distanceTo(from));
    if (hits.length && !g.spread) { reach = Math.hypot(hits[0].root.position.x - from.x, hits[0].root.position.z - from.z); hits = [hits[0]]; }
    const end = new THREE.Vector3(from.x + fx * reach, from.y, from.z + fz * reach);
    if (g.blast) hits = targets.filter(n => !(n.down > 0) && n.root.position.distanceTo(end) < g.blast);
    hits.forEach(onHit);
    const a = this.line.geometry.attributes.position;
    a.setXYZ(0, from.x, from.y, from.z); a.setXYZ(1, end.x, end.y, end.z); a.needsUpdate = true;
    this.boom.position.copy(cannon ? end : from); this.boom.scale.setScalar(cannon ? 3 : .18);
    if (!cannon) this.boom.position.add(new THREE.Vector3(fx, 0, fz));
    this.boom.visible = this.line.visible = true; this.fx = cannon ? .2 : .06;
    return true;
  }
}

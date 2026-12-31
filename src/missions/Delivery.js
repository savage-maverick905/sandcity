import * as THREE from 'three';
export class Delivery {
  money = 0; reward = 0;
  constructor(scene) {
    this.mark = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 30, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffc83d', transparent: true, opacity: .35, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    this.mark.position.y = 15; scene.add(this.mark);
  }
  next(p) {
    const x = (Math.floor(p.x / 64) + (Math.random() < .5 ? -2 : 2)) * 64 + 7, z = p.z + (Math.random() - .5) * 240;
    this.mark.position.set(x, 15, z); this.reward = Math.round(50 + Math.hypot(x - p.x, z - p.z) / 2);
  }
  update(p, car, say) {
    if (!this.reward) this.next(p);
    const dx = this.mark.position.x - p.x, dz = this.mark.position.z - p.z, d = Math.hypot(dx, dz);
    if (car && p.y < 2 && d < 5) { this.money += this.reward; say(`Delivered. You earned $${this.reward}.`); this.next(p); }
    const where = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'east' : 'west') : (dz > 0 ? 'south' : 'north');
    return `$${this.money}. Delivery ${Math.round(d)} m ${where}, drive there for $${this.reward}`;
  }
}

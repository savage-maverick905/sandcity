import * as THREE from 'three';
import { makeVehicle } from '../vehicles/VehicleFactory.js';
export class Police {
  stars = 0; health = 100; calm = 0; units = [];
  red = new THREE.MeshBasicMaterial(); blue = new THREE.MeshBasicMaterial();
  bar = new THREE.BoxGeometry(.55, .2, .35);
  constructor(scene) { this.scene = scene; }
  crime() { this.stars = Math.min(3, this.stars + 1); this.calm = 0; }
  reset() { this.stars = 0; this.health = 100; }
  spawn(u, p) {
    // drop onto the nearest north-south road, out of sight
    u.root.position.set(Math.round((p.x - 7) / 64) * 64 + 7, 0, p.z + (Math.random() < .5 ? -55 : 55)); u.speed = 0; u.stuck = 0;
  }
  update(dt, t, p, speed, world) {
    while (this.units.length < this.stars) {
      const u = makeVehicle('sedan', 0, 0, 0, '#17264d');
      for (const [m, x] of [[this.red, -.3], [this.blue, .3]]) { const l = new THREE.Mesh(this.bar, m); l.position.set(x, 1.85, -.2); u.root.add(l); }
      this.spawn(u, p); this.units.push(u); this.scene.add(u.root);
    }
    while (this.units.length > this.stars) {
      const u = this.units.pop(); this.scene.remove(u.root); u.root.children[0].geometry.dispose(); u.wheels[0].w.geometry.dispose();
    }
    const on = Math.floor(t * 4) % 2;
    this.red.color.set(on ? '#ff2338' : '#400'); this.blue.color.set(on ? '#004' : '#2f7bff');
    let seen = false, caught = false;
    for (const u of this.units) {
      const q = u.root.position, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz);
      if (d < 35 && p.y < 8) seen = true;
      if (d < 6 && p.y < 3 && speed < 3) caught = true;
      const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - u.yaw), Math.cos(Math.atan2(dx, dz) - u.yaw));
      u.yaw += Math.max(-2 * dt, Math.min(2 * dt, turn));
      u.speed = d < 5 ? 0 : Math.min(14 + this.stars * 4, u.speed + 9 * dt);
      q.x += Math.sin(u.yaw) * u.speed * dt; q.z += Math.cos(u.yaw) * u.speed * dt;
      if (world.collide(q, u.spec.r)) { u.stuck += dt; u.speed *= .9; }
      u.root.rotation.y = u.yaw;
      if (d > 120 || u.stuck > 2) this.spawn(u, p);
    }
    this.health = Math.max(0, Math.min(100, this.health + (caught ? -15 : 3) * dt));
    this.calm = seen ? 0 : this.calm + dt;
    if (this.stars && this.calm > 15) { this.stars--; this.calm = 0; }
  }
}

import { makeVehicle } from './VehicleFactory.js';
const COLORS = ['#e9e4d8', '#2d8f8a', '#d9a520', '#3457a6', '#8b2f45', '#44484f'];
export const signal = t => Math.floor(t / 8) % 2 ? 'x' : 'z'; // axis with green
export class TrafficSystem {
  list = []; count = 4;
  constructor(scene) { this.scene = scene; }
  place(c, p) {
    const axis = Math.random() < .5 ? 'x' : 'z', dir = Math.random() < .5 ? 1 : -1;
    const across = axis === 'z' ? p.x : p.z, along = axis === 'z' ? p.z : p.x;
    const k = Math.floor(across / 64) + Math.floor(Math.random() * 3) - 1;
    if (k === 0 || (axis === 'x' && k === 1)) return false; // parking and runway roads stay clear
    const lane = k * 64 + ((axis === 'z') === (dir > 0) ? 3.5 : 10.5);
    const at = along + (Math.random() < .5 ? -1 : 1) * (35 + Math.random() * 45);
    const x = axis === 'z' ? lane : at, z = axis === 'z' ? at : lane;
    if (this.list.some(o => o !== c && Math.hypot(o.root.position.x - x, o.root.position.z - z) < 9)) return false;
    c.axis = axis; c.dir = dir; c.wait = 0;
    c.yaw = axis === 'z' ? (dir > 0 ? 0 : Math.PI) : dir * Math.PI / 2;
    c.root.position.set(x, 0, z); c.root.rotation.y = c.yaw; c.root.visible = true;
    return true;
  }
  update(dt, t, p, obstacles) {
    while (this.list.length < this.count) {
      const c = makeVehicle('sedan', 0, 0, 0, COLORS[Math.random() * COLORS.length | 0]);
      c.root.visible = false; this.list.push(c); this.scene.add(c.root);
    }
    while (this.list.length > this.count) this.drop(this.list.pop());
    const green = signal(t);
    for (const c of this.list) {
      const q = c.root.position;
      if (!c.root.visible || Math.hypot(q.x - p.x, q.z - p.z) > 110 || c.wait > 14) { c.root.visible = this.place(c, p); continue; }
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      let stop = obstacles.some(o => {
        if (o === c.root.position || o.y > 3) return false;
        const dx = o.x - q.x, dz = o.z - q.z, f = dx * fx + dz * fz;
        return f > 0 && f < 9 && Math.abs(dx * fz - dz * fx) < 2.6;
      });
      const s = c.axis === 'z' ? q.z : q.x, m = ((s % 64) + 64) % 64;
      const gap = c.dir > 0 ? 64 - m : m - 14; // metres to the next junction
      if (green !== c.axis && gap > 1.5 && gap < 6) stop = true;
      c.speed = stop ? Math.max(0, c.speed - 30 * dt) : Math.min(11, c.speed + 6 * dt);
      c.wait = c.speed < .5 ? c.wait + dt : 0;
      q.x += fx * c.speed * dt; q.z += fz * c.speed * dt;
      for (const w of c.wheels) w.w.rotation.x += c.speed / c.spec.wheel * dt;
    }
  }
  drop(c) { this.scene.remove(c.root); c.root.children[0].geometry.dispose(); c.wheels[0]?.w.geometry.dispose(); }
}

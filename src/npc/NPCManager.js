import { makeCharacter } from '../player/CharacterModel.js';
const NAMES = ['Amara', 'Tunde', 'Lina', 'Marco', 'Zed', 'Priya', 'Kofi', 'Nia', 'Victor', 'Sade'];
const JOBS = ['mechanic', 'trader', 'nurse', 'driver', 'student', 'chef'];
const SHIRTS = ['#c8456b', '#2d8f8a', '#3457a6', '#e8e2d0', '#6b9a3f', '#7a4fa3'];
const any = a => a[Math.random() * a.length | 0];
export class NPCManager {
  list = []; count = 6;
  constructor(scene) { this.scene = scene; }
  spawn(n, p) {
    n.axis = any(['x', 'z']); n.dir = any([-1, 1]); n.down = n.scared = 0;
    const across = n.axis === 'z' ? p.x : p.z, along = n.axis === 'z' ? p.z : p.x;
    n.lane = (Math.floor(across / 64) + any([-1, 0, 1])) * 64 + 16.4;
    const at = along + any([-1, 1]) * (12 + Math.random() * 45);
    n.root.position.set(n.axis === 'z' ? n.lane : at, 0, n.axis === 'z' ? at : n.lane);
    n.root.rotation.set(0, 0, 0);
  }
  update(dt, p, car, horn, onHit) {
    while (this.list.length < this.count) {
      const n = makeCharacter(any(SHIRTS)); n.name = any(NAMES); n.job = any(JOBS); n.walk = 0;
      this.spawn(n, p); this.list.push(n); this.scene.add(n.root);
    }
    while (this.list.length > this.count) {
      const n = this.list.pop(); this.scene.remove(n.root); n.root.traverse(m => m.geometry?.dispose());
    }
    for (const n of this.list) {
      const q = n.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d > 90) { this.spawn(n, p); continue; }
      if (n.down > 0) { if ((n.down -= dt) <= 0) this.spawn(n, p); continue; }
      if (car && p.y < 2 && d < car.spec.r + .5 && Math.abs(car.speed) > 4) { this.knock(n); onHit(); continue; }
      if (car && d < 10 && (horn || Math.abs(car.speed) > 9)) n.scared = 2;
      let speed = 1.6;
      if (n.scared > 0) {
        n.scared -= dt; speed = 5.5;
        const k = speed * dt / (d || 1); q.x += dx * k; q.z += dz * k; n.root.rotation.y = Math.atan2(dx, dz);
      } else {
        const a = n.axis, b = a === 'x' ? 'z' : 'x';
        const off = n.lane - q[b];
        q[b] += Math.sign(off) * Math.min(Math.abs(off), 3 * dt);
        const before = q[a]; q[a] += n.dir * speed * dt;
        const corner = v => Math.floor((v - 16.4) / 64);
        if (Math.abs(off) < .2 && corner(before) !== corner(q[a]) && Math.random() < .5) {
          const at = Math.round((q[a] - 16.4) / 64) * 64 + 16.4;
          n.lane = at; n.axis = b; n.dir = any([-1, 1]);
        }
        n.root.rotation.y = a === 'z' ? (n.dir > 0 ? 0 : Math.PI) : n.dir * Math.PI / 2;
      }
      n.walk += dt * speed * 3;
      n.limbs.forEach((l, i) => l.rotation.x = Math.sin(n.walk) * .6 * (i % 3 === 0 ? 1 : -1));
    }
  }
  knock(n) { n.down = 6; n.root.rotation.x = -Math.PI / 2; n.root.position.y = .3; }
  near(p, r = 2.5) { return this.list.find(n => !n.down && n.down <= 0 && n.root.position.distanceTo(p) < r); }
  talk(p, hour, wanted) {
    const n = this.near(p); if (!n) return null;
    const line = wanted ? 'Stay away from me, the police are looking for you!' : hour < 6 || hour > 19 ? 'Late night. I am heading home.' : any(['Traffic is wild today.', 'Have you seen the jet on the runway road?', 'The army left a tank parked nearby.', 'Work never ends.']);
    return `${n.name}, ${n.job}: ${line}`;
  }
}

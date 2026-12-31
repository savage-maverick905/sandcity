import * as THREE from 'three';
import { Batch } from '../world/geo.js';
export const SPECS = {
  sports: { name: 'Sports car', max: 42, acc: 17, turn: 2.1, r: 1.7, wheel: .45, axles: [1.5, -1.45], track: 1.05, seat: 1.25 },
  truck: { name: 'Cargo truck', max: 24, acc: 7, turn: 1.3, r: 2.4, wheel: .65, axles: [2.6, -1, -2.5], track: 1.25, seat: 2.7 },
  apc: { name: 'Army APC', max: 20, acc: 8, turn: 1.5, r: 2.3, wheel: .7, axles: [2.1, .65, -.8, -2.2], track: 1.45, seat: 2.6 },
  sedan: { name: 'Sedan', max: 30, acc: 11, turn: 1.9, r: 1.7, wheel: .42, axles: [1.45, -1.4], track: 1, seat: 1.3 },
  tank: { name: 'Battle tank', max: 14, acc: 6, turn: 1.1, r: 2.8, wheel: .5, axles: [], track: 1.6, seat: 3 },
  cargo: { fly: 26, name: 'Army cargo plane', max: 55, acc: 9, turn: .6, r: 3.5, wheel: .6, axles: [3.5, -1], track: 1.8, seat: 4.2 },
  jet: { fly: 32, name: 'Fighter jet', max: 85, acc: 18, turn: 1.1, r: 2.2, wheel: .35, axles: [2.5, -1.2], track: 1.1, seat: 2.4 }
};
const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, side: THREE.DoubleSide });
function profile(points, width) {
  const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 1 });
  g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2); return g;
}
export function makeVehicle(type, x, z, yaw = 0, paint) {
  const spec = SPECS[type], b = new Batch(), glass = '#1c3550', lamp = '#fff6c9', tail = '#ff2f3d';
  if (type === 'sports') {
    b.add(profile([[-2.3, .35], [2.3, .35], [2.35, .7], [1, 1], [-2.2, 1.05]], 2), '#e8412c');
    b.add(profile([[-1.4, 1], [-.8, 1.55], [.2, 1.55], [1.05, 1]], 1.7), glass);
    b.box(1.6, .1, 1, '#e8412c', 0, 1.62, -.3).box(2.1, .1, .5, '#151515', 0, 1.35, -2.1).box(.1, .3, .2, '#151515', .7, 1.2, -2.1).box(.1, .3, .2, '#151515', -.7, 1.2, -2.1);
    for (const s of [-.65, .65]) b.box(.45, .15, .1, lamp, s, .68, 2.42).box(.5, .15, .1, tail, s, .85, -2.4);
  } else if (type === 'truck') {
    b.add(profile([[1.4, .8], [3.6, .8], [3.6, 2], [3, 3.2], [1.4, 3.2]], 2.5), '#1f6fb2');
    b.box(2.56, .8, 1, glass, 0, 2.5, 2.4).box(2.2, .9, .1, glass, 0, 2.55, 3.45).box(1.6, .3, 6.6, '#222', 0, .9, 0).box(2.7, 2.6, 4.6, '#e8e2d0', 0, 2.4, -1.2);
    for (const s of [-.9, .9]) b.box(.4, .25, .1, lamp, s, 1.2, 3.72).box(.3, .25, .1, tail, s, 1.3, -3.55);
  } else if (type === 'apc') {
    b.add(profile([[-3, .8], [2.4, .8], [3.3, 1.4], [2, 2.3], [-2.8, 2.3], [-3.2, 1.6]], 2.5), '#5d6b3f');
    b.cyl(.9, 1.15, .7, '#4a5732', 0, 2.65, -.4, 8).box(.2, .2, 2.6, '#22261c', 0, 2.75, 1.4).box(1.6, .2, .1, glass, 0, 1.95, 2.6).cyl(.02, .02, 1.6, '#222', -.8, 3.1, -2.4, 4);
    for (const s of [-.95, .95]) b.box(.3, .25, .1, lamp, s, 1.35, 3.38).box(.2, .2, .1, tail, s, 1.5, -3.3);
  } else if (type === 'sedan') {
    b.add(profile([[-2.2, .4], [2.2, .4], [2.25, .85], [1.1, 1.05], [-2.15, 1.1]], 1.9), paint).add(profile([[-1.3, 1.05], [-.85, 1.65], [.5, 1.65], [1.1, 1.05]], 1.65), glass).box(1.7, .1, 1.4, paint, 0, 1.72, -.18);
    for (const s of [-.6, .6]) b.box(.4, .15, .1, lamp, s, .75, 2.33).box(.4, .15, .1, tail, s, .9, -2.3);
  } else if (type === 'tank') {
    for (const s of [-1.55, 1.55]) b.add(profile([[-3, .1], [2.8, .1], [3.5, .8], [2.9, 1.2], [-3.2, 1.2], [-3.5, .7]], .8), '#262a22', s, 0, 0);
    b.add(profile([[-3.2, .9], [2.8, .9], [3.3, 1.3], [2.2, 1.8], [-3, 1.8]], 2.5), '#66724a').add(profile([[-1.8, 1.8], [1.4, 1.8], [.8, 2.7], [-1.5, 2.7]], 2.1), '#515d38').box(.28, .28, 4, '#3a4228', 0, 2.3, 3).cyl(.4, .4, .2, '#3a4228', -.5, 2.8, -.6);
  } else if (type === 'cargo') {
    const hull = new THREE.CylinderGeometry(1.6, 1.6, 10, 10); hull.rotateX(Math.PI / 2);
    b.add(hull, '#788264', 0, 2.6, 0).add(new THREE.SphereGeometry(1.6, 10, 8).scale(1, 1, 1.4), '#788264', 0, 2.6, 5)
      .box(2, .7, .8, glass, 0, 3.4, 6.4).box(16, .25, 2.4, '#66704f', 0, 4.3, .5).box(6.5, .2, 1.4, '#66704f', 0, 3.2, -5.6)
      .add(profile([[-6.3, 3], [-4, 3.8], [-5.2, 6.2], [-6.5, 6.2]], .2), '#515d38');
    for (const s of [-5.5, -3, 3, 5.5]) b.box(.8, .8, 1.8, '#3f4630', s, 3.9, 1.2).box(1.8, .12, .08, '#1b1d18', s, 3.9, 2.15);
  } else {
    const hull = new THREE.CylinderGeometry(.75, .6, 7, 10); hull.rotateX(Math.PI / 2);
    const nose = new THREE.ConeGeometry(.75, 2.6, 10); nose.rotateX(Math.PI / 2);
    b.add(hull, '#8b97a3', 0, 1.7, -.5).add(nose, '#56616c', 0, 1.7, 4.3);
    b.add(new THREE.SphereGeometry(.6, 10, 6).scale(.9, .9, 2), glass, 0, 2.25, 1.6);
    for (const [span, chord, at, y] of [[4.8, 2.8, -.6, 1.6], [2.5, 1.4, -3.4, 1.7]]) for (const s of [-1, 1]) {
      const w = new THREE.ExtrudeGeometry(new THREE.Shape([[0, chord / 2], [s * span, -chord / 2], [s * span, -chord * .85], [0, -chord / 2]].map(p => new THREE.Vector2(...p))), { depth: .12, bevelEnabled: false });
      w.rotateX(Math.PI / 2); b.add(w, '#77828e', s * .4, y, at);
    }
    b.add(profile([[-4, 2], [-2.4, 2], [-3.6, 4], [-4.2, 4]], .14), '#56616c').cyl(.45, .45, .2, '#ff9a3c', 0, .0, 0).parts.at(-1).rotateX(Math.PI / 2).translate(0, 1.7, -4);
  }
  const root = new THREE.Group(), body = b.mesh(mat), wheels = [];
  root.add(body);
  const wg = new THREE.CylinderGeometry(spec.wheel, spec.wheel, .4, 12); wg.rotateZ(Math.PI / 2);
  const tyre = new Batch().add(wg, '#17181c').box(.44, spec.wheel * 1.2, .12, '#c9ced6').mesh(mat).geometry;
  spec.axles.forEach((az, i) => {
    for (const s of type === 'jet' && i === 0 ? [0] : [-1, 1]) {
      const pivot = new THREE.Group(), w = new THREE.Mesh(tyre, mat);
      pivot.position.set(s * spec.track, spec.wheel, az); pivot.add(w); root.add(pivot); wheels.push({ pivot, w, front: i === 0 });
    }
  });
  root.position.set(x, 0, z); root.rotation.set(0, yaw, 0, 'YXZ');
  return { type, spec, root, wheels, yaw, speed: 0, vy: 0 };
}

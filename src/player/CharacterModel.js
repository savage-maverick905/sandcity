import * as THREE from 'three';
import { Batch } from '../world/geo.js';
export function makeCharacter(shirt = '#e9a020') {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group();
  const body = new Batch().box(.8, .85, .45, shirt, 0, 1.25, 0).box(.56, .52, .5, '#f0bd93', 0, 1.95, 0)
    .box(.62, .2, .56, '#3a2418', 0, 2.25, 0).box(.09, .09, .03, '#132033', .13, 2, .26).box(.09, .09, .03, '#132033', -.13, 2, .26)
    .box(.26, .04, .03, '#8a3b30', 0, 1.82, .26).box(.6, .6, .2, '#0f5c4a', 0, 1.3, -.32).mesh(mat);
  root.add(body);
  const limbs = [[-.21, .83, '#27476e', .36], [.21, .83, '#27476e', .36], [.56, 1.65, '#f0bd93', .28], [-.56, 1.65, '#f0bd93', .28]].map(([x, y, c, w]) => {
    const limb = new Batch().box(w, .83, w, c, 0, -.4, 0).box(w + .02, .2, w + .06, w > .3 ? '#f4f1e8' : '#e9a020', 0, w > .3 ? -.75 : -.08, 0).mesh(mat);
    limb.position.set(x, y, 0); root.add(limb); return limb;
  });
  return { root, limbs };
}

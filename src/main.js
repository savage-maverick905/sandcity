import * as THREE from 'three';
import { ChunkManager } from './world/ChunkManager.js';
import { makeVehicle } from './vehicles/VehicleFactory.js';
import { drive } from './vehicles/VehiclePhysics.js';
import { makeCharacter } from './player/CharacterModel.js';
import { TrafficSystem, signal } from './vehicles/TrafficSystem.js';
import { AudioManager } from './audio/AudioManager.js';
import { NPCManager } from './npc/NPCManager.js';
import { Police } from './npc/Police.js';
import { Weather } from './world/Weather.js';
import { Delivery } from './missions/Delivery.js';
import * as store from './save/SaveManager.js';
import { Weapons } from './combat/Weapons.js';
import { InputManager } from './controls/InputManager.js';

const $ = id => document.getElementById(id), canvas = $('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, .2, 500);
scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0, 40, 120);
const hemi = new THREE.HemisphereLight('#dcebff', '#66584a', 1.6), sun = new THREE.DirectionalLight('#fff0d0', 2);
scene.add(hemi, sun);
const world = new ChunkManager(scene), input = new InputManager(canvas), hero = makeCharacter();
hero.root.position.set(16, 0, 30); scene.add(hero.root);
const cars = [makeVehicle('sports', 10, 34), makeVehicle('truck', 4, 50), makeVehicle('apc', 10, 66), makeVehicle('jet', 30, 7, Math.PI / 2), makeVehicle('tank', 4, 88), makeVehicle('cargo', 34, 71, Math.PI / 2)];
const traffic = new TrafficSystem(scene), audio = new AudioManager();
let time = 0, punch = 0, toastFor = 0;
const peds = new NPCManager(scene), police = new Police(scene), toast = document.createElement('div');
toast.style.cssText = 'position:fixed;top:80px;left:12%;right:12%;text-align:center;background:#132033e6;border-radius:10px;padding:8px;pointer-events:none';
toast.hidden = true; document.body.append(toast);
const say = text => { toast.textContent = text; toast.hidden = false; toastFor = 4; };
cars.forEach(c => scene.add(c.root));

let saved = {}; try { saved = JSON.parse(localStorage.getItem('sandcity')) || {}; } catch {}
let quality = saved.quality ?? 0, cap = saved.cap ?? 30, scale = 1;
let yaw = 0, pitch = .25, view = 0, car = null, vy = 0, walk = 0, clock = .35, last = 0, frames = 0, since = 0, fps = 0;
const weather = new Weather(scene), jobs = new Delivery(scene);
let ready = false, saveIn = 5, job = '';
store.load().then(s => {
  if (s) { hero.root.position.set(s.x, 0, s.z); clock = s.clock; jobs.money = s.money; }
  ready = true;
}).catch(() => say('Saving is unavailable in this browser.'));
const guns = new Weapons(scene), muzzle = new THREE.Vector3();
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, [.9, 1.25, 1.75][quality]) * scale);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
function apply() {
  world.radius = quality === 2 ? 2 : 1; weather.base = [110, 140, 190][quality]; traffic.count = [4, 6, 10][quality]; peds.count = [6, 12, 20][quality]; resize();
  try { localStorage.setItem('sandcity', JSON.stringify({ quality, cap })); } catch {}
}
addEventListener('resize', resize);
$('quality').value = quality; $('cap').value = cap;
$('quality').onchange = e => { quality = +e.target.value; scale = 1; apply(); };
$('cap').onchange = e => { cap = +e.target.value; apply(); };
$('gear').onclick = () => { $('menu').hidden = false; }; $('close').onclick = () => { $('menu').hidden = true; };
apply();
$('new').onclick = () => { ready = false; store.clear().finally(() => location.reload()); };

const near = () => [...cars, ...traffic.list].find(c => c.root.visible && c.root.position.distanceTo(hero.root.position) < c.spec.r + 3);
function interact() {
  if (car) {
    const p = car.root.position;
    if (p.y > .1 || Math.abs(car.speed) > 3) return;
    car.speed = 0;
    hero.root.position.set(p.x + Math.cos(car.yaw) * (car.spec.r + 1), 0, p.z - Math.sin(car.yaw) * (car.spec.r + 1));
    car = null;
  } else {
    car = near() || null;
    const i = traffic.list.indexOf(car);
    if (i >= 0) { traffic.list.splice(i, 1); cars.push(car); car.speed = 0; }
  }
  if (car) yaw = car.yaw;
  hero.root.visible = !car; view = 0;
}
function onFoot(dt) {
  const a = input.axis(), p = hero.root.position, len = Math.min(1, Math.hypot(a.x, a.y));
  const fx = Math.sin(yaw), fz = Math.cos(yaw), dx = fx * a.y - fz * a.x, dz = fz * a.y + fx * a.x;
  const speed = input.held.b ? 9 : 4.5;
  if (len > .05) {
    const n = Math.hypot(dx, dz);
    p.x += dx / n * len * speed * dt; p.z += dz / n * len * speed * dt;
    hero.root.rotation.y = Math.atan2(dx, dz); walk += dt * speed * 2;
  }
  if (input.pressed.a && p.y === 0) vy = 7;
  vy -= 20 * dt; p.y = Math.max(0, p.y + vy * dt); if (p.y === 0) vy = 0;
  world.collide(p, .45);
  for (const c of [...cars, ...traffic.list]) {
    if (!c.root.visible) continue;
    const q = c.root.position, d = Math.hypot(p.x - q.x, p.z - q.z), r = c.spec.r + .3;
    if (q.y < 2 && d < r && d > 0) { p.x = q.x + (p.x - q.x) / d * r; p.z = q.z + (p.z - q.z) / d * r; }
  }
  const s = Math.sin(walk) * .8 * len;
  hero.limbs.forEach((l, i) => l.rotation.x = i % 3 === 0 ? s : -s);
}
const eye = new THREE.Vector3(), look = new THREE.Vector3();
function cameraUpdate(dt) {
  const t = car ? car.root.position : hero.root.position;
  if (car && Math.abs(car.speed) > 2) yaw += Math.atan2(Math.sin(car.yaw - yaw), Math.cos(car.yaw - yaw)) * Math.min(1, 2.5 * dt);
  const fx = Math.sin(yaw), fz = Math.cos(yaw), first = view === 1;
  const h = car ? car.spec.seat : 1.95;
  if (first) {
    const f = car ? car.spec.r * .8 : .3;
    camera.position.set(t.x + fx * f, t.y + h + (car ? .3 : 0), t.z + fz * f);
    look.set(camera.position.x + fx, camera.position.y - Math.sin(pitch - .2), camera.position.z + fz);
  } else {
    let dist = car ? (view === 2 ? 20 : car.spec.fly ? 18 : 11) : 6;
    const probe = eye.set(t.x, t.y + h, t.z);
    for (let d = 1; d <= dist; d += .5) {
      probe.set(t.x - fx * d, t.y + h + pitch * d, t.z - fz * d);
      if (world.collide(probe, .3)) { dist = Math.max(1.5, d - .7); break; }
    }
    camera.position.set(t.x - fx * dist, t.y + h + pitch * dist, t.z - fz * dist);
    look.set(t.x, t.y + h - .3, t.z);
  }
  camera.lookAt(look);
  hero.root.visible = !car && !first;
  const fov = 65 + (car ? Math.abs(car.speed) / car.spec.max * 14 : 0);
  if (Math.abs(fov - camera.fov) > .3) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
const night = new THREE.Color('#111a38'), day = new THREE.Color('#8cc6ea'), dusk = new THREE.Color('#e98a5c');
function sky(dt) {
  clock = (clock + dt / 480) % 1; // 8 minute day
  const e = Math.sin((clock - .25) * Math.PI * 2), l = THREE.MathUtils.clamp(e * 2 + .4, 0, 1);
  scene.background.lerpColors(night, day, l).lerp(dusk, Math.max(0, 1 - Math.abs(e) * 4) * .7);
  scene.fog.color.copy(scene.background);
  hemi.intensity = .45 + l * 1.2; sun.intensity = l * 2; sun.position.set(Math.cos((clock - .25) * 6.283), Math.max(.1, e), .4);
  world.glow.color.setScalar(1 - l * .45);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 1000 / cap - 2) return;
  const real = (now - last) / 1000, dt = Math.min(.05, real); last = now;
  if (!$('menu').hidden || document.hidden) { audio.update(null); return; }
  yaw -= input.lookX * .006; pitch = THREE.MathUtils.clamp(pitch + input.lookY * .004, -.1, 1); input.lookX = input.lookY = 0;
  if (input.pressed.use) {
    const line = !car && !near() && peds.talk(hero.root.position, Math.floor(clock * 24), police.stars);
    if (line) say(line); else interact();
  }
  if (input.pressed.cam) view = (view + 1) % (car ? 3 : 2);
  if (car) {
    const a = input.axis(), jet = !!car.spec.fly;
    drive(car, { x: a.x, y: a.y, up: input.held.a, wet: weather.wet > .5, brake: input.held.b || (!jet && input.held.a) }, dt, world);
  } else onFoot(dt);
  time += dt;
  const others = [...cars, ...traffic.list].filter(c => c.root.visible);
  traffic.update(dt, time, (car || hero).root.position, [...others.map(c => c.root.position), ...(car ? [] : [hero.root.position])]);
  if (car) for (const c of others) {
    const p = car.root.position, q = c.root.position, d = Math.hypot(p.x - q.x, p.z - q.z), r = (car.spec.r + c.spec.r) * .85;
    if (c !== car && d > 0 && d < r && p.y < 3 && q.y < 3) { p.x = q.x + (p.x - q.x) / d * r; p.z = q.z + (p.z - q.z) / d * r; car.speed *= .6; }
  }
  for (const k of ['x', 'z']) world.lights[k].color.set(signal(time) === k ? '#3dff7a' : '#ff3b45');
  audio.volume = +$('volume').value; audio.update(car, car?.type !== 'tank' && input.held.horn || input.keys.KeyH, weather.wet);
  const pos = (car || hero).root.position;
  peds.update(dt, pos, car, input.held.horn, () => { police.crime(); say('You hit someone. Police alerted.'); });
  punch -= dt;
  if (!car && !guns.i && input.pressed.horn && punch <= 0) {
    punch = .5;
    const n = peds.near(hero.root.position, 1.8);
    if (n) { peds.knock(n); police.crime(); say('Assault reported.'); }
  }
  if (punch > .25) hero.limbs[2].rotation.x = -1.5;
  if (input.pressed.wpn && !car) guns.swap();
  guns.tick(dt);
  const tank = car?.type === 'tank';
  if (tank ? input.held.horn : !car && guns.i && input.held.horn) {
    const aim = tank ? car.yaw : yaw;
    muzzle.copy(pos).y += tank ? 2.3 : 1.4;
    if (!tank) hero.root.rotation.y = aim;
    if (guns.fire(muzzle, aim, tank, world, peds.list, n => { peds.knock(n); police.crime(); })) {
      audio.shot(tank);
      peds.list.forEach(n => { if (n.root.position.distanceTo(pos) < 30) n.scared = 3; });
    }
  }
  if (guns.i && !car) hero.limbs[2].rotation.x = -1.57;
  $('aim').hidden = !!car || !guns.i;
  police.update(dt, time, pos, car ? Math.abs(car.speed) : 0, world);
  if (police.health <= 0) {
    if (car) { car.speed = 0; car = null; }
    hero.root.position.set(16, 0, 30); hero.root.visible = true; view = 0; police.reset(); say('Arrested. You were released downtown.');
  }
  if ((toastFor -= dt) <= 0) toast.hidden = true;
  input.pressed = {};
  world.update((car || hero).root.position); sky(dt); cameraUpdate(dt); weather.update(dt, camera, sun);
  const here = (car || hero).root.position;
  job = jobs.update(here, car, say);
  if (ready && (saveIn -= dt) <= 0) { saveIn = 5; store.save({ x: here.x, z: here.z, clock, money: jobs.money }).catch(() => {}); } renderer.render(scene, camera);
  frames++; since += real;
  if (since >= 1) {
    fps = Math.round(frames / since); frames = since = 0;
    if (fps < cap * .8 && scale > .6) { scale -= .1; resize(); }
    else if (fps >= cap * .95 && scale < 1) { scale += .1; resize(); }
  }
  const hour = Math.floor(clock * 24), target = !car && near();
  $('speed').textContent = car ? `${Math.round(Math.abs(car.speed) * 3.6)} km/h` : 'Sandcity';
  $('status').textContent = `Health ${Math.round(police.health)}, wanted ${police.stars}/3, ${String(hour).padStart(2, '0')}:00, ${fps} fps${car ? ', ' + car.spec.name + (car.spec.fly ? ', alt ' + Math.round(car.root.position.y) + ' m' : '') : target ? ', ' + target.spec.name + ' nearby' : ''}`;
  $('status').textContent += `, ${weather.name}, ${guns.label}. ${job}`;
  const names = car ? ['Exit', 'Camera', car.spec.fly ? 'Climb' : 'Brake', car.spec.fly ? 'Dive' : 'Drift', car.type === 'tank' ? 'Fire' : 'Horn', 'Weapon'] : ['Use', 'Camera', 'Jump', 'Run', guns.i ? 'Fire' : 'Punch', 'Weapon'];
  document.querySelectorAll('[data-k]').forEach((b, i) => { if (b.textContent !== names[i]) b.textContent = names[i]; });
}
requestAnimationFrame(frame);

export function drive(v, input, dt, world) {
  const { spec, root } = v, p = root.position, jet = v.type === 'jet';
  const { x, y } = input, air = p.y > .05;
  if (y > .1) v.speed += spec.acc * y * dt;
  else if (y < -.1) v.speed += spec.acc * y * (v.speed > 0 ? 2 : .5) * dt;
  else v.speed *= 1 - (jet ? .08 : .5) * dt;
  if (!jet && input.brake) v.speed *= 1 - 3 * dt;
  v.speed = Math.max(air ? 0 : -8, Math.min(spec.max, v.speed));
  const grip = Math.max(-1, Math.min(1, v.speed / 8));
  const steer = Math.max(-1, Math.min(1, x));
  v.yaw -= steer * spec.turn * (air ? 1 : grip) * (input.brake && !jet ? 1.6 : 1) * dt;
  if (jet) {
    let climb = 0;
    if (input.up && v.speed > 32) climb = 14;
    else if (input.brake && air) climb = -16;
    else if (air && v.speed < 30) climb = -10;
    v.vy += (climb - v.vy) * Math.min(1, 3 * dt);
    p.y = Math.max(0, Math.min(180, p.y + v.vy * dt));
    if (p.y === 0) v.vy = Math.max(0, v.vy);
    root.rotation.x = -Math.atan2(v.vy, Math.max(v.speed, 20));
    root.rotation.z += (steer * (air ? .6 : 0) - root.rotation.z) * Math.min(1, 4 * dt);
  } else root.rotation.z = steer * grip * .04;
  p.x += Math.sin(v.yaw) * v.speed * dt; p.z += Math.cos(v.yaw) * v.speed * dt;
  if (world.collide(p, spec.r)) v.speed *= -.25;
  root.rotation.y = v.yaw;
  for (const w of v.wheels) { w.w.rotation.x += v.speed / spec.wheel * dt; if (w.front) w.pivot.rotation.y = -steer * .45; }
}

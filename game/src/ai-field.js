// The rival field: each driver brakes for the corner ahead, hunts the
// racing line, defends the inside and rubber-bands gently so the pack
// stays close for the whole race without ever feeling scripted.
import { SEGMENT_LENGTH, findSegment } from './tracks.js';
import { SILHOUETTES } from './cars.js';
import { MAX_SPEED, ACCEL, BRAKING } from './physics.js';

export function cornerSpeedAhead(state, z, lookahead) {
  let worst = 0;
  for (let i = 0; i < lookahead; i += 4) {
    const seg = findSegment(state.road, z + i * SEGMENT_LENGTH);
    worst = Math.max(worst, Math.abs(seg.curve));
  }
  // curve 0 = flat out, curve 5 = hairpin at a third of top speed
  return MAX_SPEED * Math.max(0.34, 1 - worst * 0.135);
}

export function updateRival(state, r, dt) {
  const spec = SILHOUETTES[r.car];
  const seg = findSegment(state.road, r.z);
  const lookahead = Math.floor(10 + (r.speed / MAX_SPEED) * 26);
  let target = Math.min(MAX_SPEED * spec.topSpeed * r.skill,
    cornerSpeedAhead(state, r.z, lookahead) * (0.94 + r.skill * 0.08));

  // Gentle rubber-banding keeps the field in one picture all race long.
  const gapToPlayer = r.total - state.player.total;
  if (gapToPlayer > 26000) target *= 0.965;
  else if (gapToPlayer < -26000) target *= 1.035;

  // Traffic: lift and move over rather than drive through a slower car.
  let avoid = 0;
  for (const other of state.racers) {
    if (other === r) continue;
    const gap = other.total - r.total;
    if (gap > 0 && gap < 3600 && Math.abs(other.x - r.x) < 0.5) {
      avoid = other.x > r.x ? -1 : 1;
      if (gap < 1500) target = Math.min(target, other.speed * 1.02);
    }
  }

  if (r.speed < target) r.speed += ACCEL * spec.accel * 0.92 * dt;
  else r.speed += BRAKING * 0.82 * dt;
  r.speed = Math.max(0, Math.min(MAX_SPEED * 1.06, r.speed));

  // Racing line: outside on entry, clip the apex, drift wide on exit.
  r.wobble += dt * (0.5 + r.skill * 0.4);
  const line = Math.max(-0.72, Math.min(0.72, -seg.curve * 0.16)) + Math.sin(r.wobble) * 0.07;
  const wantX = avoid !== 0 ? r.x + avoid * 0.8 : line;
  const steerRate = dt * (0.55 + (r.speed / MAX_SPEED) * 0.8);
  r.x += Math.max(-steerRate, Math.min(steerRate, wantX - r.x));
  r.x = Math.max(-0.92, Math.min(0.92, r.x));
  r.drifting = Math.abs(seg.curve) > 3.4 && r.speed > MAX_SPEED * 0.55;
}

export function raceOrder(state) {
  return [...state.racers].sort((a, b) =>
    (b.finished - a.finished) || (a.finishTime - b.finishTime) * (a.finished ? 1 : 0) ||
    b.total - a.total);
}

export function updateGaps(state) {
  const order = raceOrder(state);
  const leader = order[0];
  for (const r of order) {
    const dist = leader.total - r.total;
    r.gap = dist <= 0 ? 0 : dist / Math.max(2400, r.speed);
  }
  state.order = order;
  state.playerPosition = order.indexOf(state.player) + 1;
  return order;
}

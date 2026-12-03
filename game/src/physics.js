// Player physics: braking zones, drift-boost chains, slipstream and nitro.
// Corners reward braking early: carry too much speed into a curve and the
// car washes wide, scrubs speed and shakes until it is back on line.
import { SEGMENT_LENGTH, findSegment } from './tracks.js';
import { SILHOUETTES } from './cars.js';

export const MAX_SPEED = SEGMENT_LENGTH * 62;      // ~312 km/h on the readout
export const ACCEL = MAX_SPEED / 4.6;
export const BRAKING = -MAX_SPEED / 1.15;
export const DECEL = -MAX_SPEED / 7;
export const OFFROAD_DECEL = -MAX_SPEED / 1.4;
export const OFFROAD_LIMIT = MAX_SPEED / 3.4;
export const CENTRIFUGAL = 0.31;

export function kmh(speed) { return Math.round(speed / MAX_SPEED * 312); }

export function updatePlayer(state, dt, input) {
  const p = state.player;
  const spec = SILHOUETTES[p.car];
  const seg = findSegment(state.road, p.z);
  const speedPct = p.speed / MAX_SPEED;
  const dx = dt * 2.15 * speedPct;

  const steering = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  p.steer = steering;
  p.x += dx * steering * spec.grip;
  p.x -= dx * speedPct * seg.curve * CENTRIFUGAL;

  // Drift: hold the handbrake while steering to slide; the slide charges a
  // boost that fires on release, chained drifts charge it faster.
  const wantDrift = input.drift && steering !== 0 && speedPct > 0.34;
  p.drifting = wantDrift;
  if (wantDrift) {
    p.drift = Math.min(1, p.drift + dt * (0.55 + state.driftChain * 0.16));
    p.x += dx * steering * 0.85;
    p.speed += DECEL * 0.55 * dt;
    state.driftTime += dt;
  } else if (p.drift > 0.25) {
    p.boost = Math.max(p.boost, p.drift);
    state.driftChain += 1;
    state.bestChain = Math.max(state.bestChain, state.driftChain);
    p.drift = 0;
  } else {
    p.drift = Math.max(0, p.drift - dt * 1.6);
    if (!input.drift) state.driftChain = 0;
  }

  // Slipstream: sit in a rival's wake to charge, then slingshot past.
  p.slipTarget = null;
  for (const r of state.racers) {
    if (r === p) continue;
    const gap = r.total - p.total;
    if (gap > 500 && gap < 5200 && Math.abs(r.x - p.x) < 0.34) { p.slipTarget = r; break; }
  }
  if (p.slipTarget && speedPct > 0.5) {
    p.slip = Math.min(1, p.slip + dt * 0.8);
    p.speed += ACCEL * 0.34 * dt;
  } else p.slip = Math.max(0, p.slip - dt * 0.9);

  // Nitro meter, refilled by clean sectors and drift chains.
  if (input.nitro && state.nitro > 0.02 && speedPct > 0.25) {
    state.nitro = Math.max(0, state.nitro - dt * 0.42);
    p.boost = Math.max(p.boost, 0.72);
    p.nitroOn = true;
  } else p.nitroOn = false;

  const top = MAX_SPEED * spec.topSpeed * (p.boost > 0 ? 1.13 : 1);
  if (input.up) p.speed += ACCEL * spec.accel * dt;
  else if (input.down) p.speed += BRAKING * dt;
  else p.speed += DECEL * dt;
  if (p.boost > 0) { p.speed += ACCEL * 0.85 * dt; p.boost = Math.max(0, p.boost - dt * 0.5); }

  const offroad = Math.abs(p.x) > 1.02;
  p.offroad = offroad;
  if (offroad && p.speed > OFFROAD_LIMIT) p.speed += OFFROAD_DECEL * dt;
  p.x = Math.max(-2.35, Math.min(2.35, p.x));
  p.speed = Math.max(0, Math.min(top, p.speed));

  // Scrapes: rivals and roadside furniture cost speed and paint.
  p.scrape = 0;
  for (const r of state.racers) {
    if (r === p) continue;
    if (Math.abs(r.total - p.total) < 620 && Math.abs(r.x - p.x) < 0.42) {
      p.speed *= 1 - dt * 1.5;
      p.x += (p.x < r.x ? -1 : 1) * dt * 0.9;
      p.scrape = 1;
    }
  }
  for (const s of seg.sprites) {
    if (Math.abs(s.offset - p.x) < 0.24 && p.speed > OFFROAD_LIMIT) {
      p.speed = OFFROAD_LIMIT; p.scrape = 1;
    }
  }
  return seg;
}

export function advanceRacer(state, r, dt) {
  const before = r.total;
  r.total += r.speed * dt;
  r.z = ((r.total % state.road.trackLength) + state.road.trackLength) % state.road.trackLength;
  const lapLen = state.road.trackLength;
  const lapBefore = Math.floor(Math.max(0, before) / lapLen);
  const lapAfter = Math.floor(Math.max(0, r.total) / lapLen);
  if (lapAfter > lapBefore && before > -100) {
    r.lastLap = r.lapTime;
    if (r.lapTime > 5) r.bestLap = Math.min(r.bestLap, r.lapTime);
    r.lapTime = 0;
    r.lap = lapAfter + 1;
    if (r === state.player) {
      state.nitro = Math.min(1, state.nitro + 0.3);
      state.flash = r.lap > state.circuit.laps ? 'FINISH' : `LAP ${r.lap} / ${state.circuit.laps}`;
      state.flashTime = 2.2;
    }
    if (r.lap > state.circuit.laps && !r.finished) {
      r.finished = true; r.finishTime = state.raceTime;
    }
  }
  r.lapTime += dt;
}

// AURORA APEX — 4 circuits, 12 racers, 3 laps, drift-boost + slipstream.
// State machine: menu -> countdown -> race -> results -> next round.
import { CIRCUITS, buildRoad, SEGMENT_LENGTH } from './tracks.js';
import { FIELD, makeRacer, placeOnGrid } from './cars.js';
import { MAX_SPEED, updatePlayer, advanceRacer } from './physics.js';
import { updateRival, updateGaps } from './ai-field.js';
import { renderRace, PLAYER_Z } from './render-road.js';
import { drawHud } from './hud.js';
import { drawMenu, drawCountdown, drawResults, awardPoints } from './championship.js';
import { RaceAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
canvas.width = W; canvas.height = H;

const audio = new RaceAudio();
const input = { left: false, right: false, up: false, down: false, drift: false, nitro: false };

const state = {
  phase: 'menu', time: 0, round: 0, circuit: CIRCUITS[0], road: null,
  racers: FIELD.map((spec, i) => makeRacer(spec, i)),
  player: null, order: [], playerPosition: 8, position: 0,
  countdown: 0, raceTime: 0, nitro: 0.55, driftChain: 0, bestChain: 0,
  driftTime: 0, flash: '', flashTime: 0, skyOffset: 0, input,
  beeped: 99, awarded: false,
};
state.player = state.racers[0];

function setupRound(round) {
  state.round = round;
  state.circuit = CIRCUITS[round];
  state.road = buildRoad(state.circuit);
  for (const r of state.racers) {
    r.lap = 1; r.lapTime = 0; r.bestLap = Infinity; r.lastLap = 0;
    r.finished = false; r.finishTime = 0; r.drift = 0; r.boost = 0; r.slip = 0;
  }
  placeOnGrid(state.racers, state.road.trackLength);
  state.position = ((state.player.total % state.road.trackLength)
    + state.road.trackLength) % state.road.trackLength;
  state.raceTime = 0; state.nitro = 0.55; state.driftChain = 0;
  state.flash = ''; state.flashTime = 0; state.awarded = false;
  updateGaps(state);
}

function startRace() {
  setupRound(state.round);
  state.phase = 'countdown';
  state.countdown = 3.6; state.beeped = 99;
  audio.ensure();
}

function finishRace() {
  state.phase = 'results';
  if (!state.awarded) { awardPoints(state.order); state.awarded = true; }
  audio.chime();
}

function stepRace(dt) {
  state.raceTime += dt;
  updatePlayer(state, dt, input);
  for (const r of state.racers) {
    if (r !== state.player) updateRival(state, r, dt);
  }
  for (const r of state.racers) advanceRacer(state, r, dt);
  state.position = ((state.player.total % state.road.trackLength)
    + state.road.trackLength) % state.road.trackLength;
  state.skyOffset += state.player.speed * dt * 0.00004
    * (1 + Math.abs(state.player.steer || 0));
  updateGaps(state);
  if (state.flashTime > 0) state.flashTime -= dt;
  if (state.player.finished && state.phase === 'race') finishRace();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  state.time += dt;

  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n !== state.beeped && n >= 0) { state.beeped = n; audio.beep(n === 0); }
    if (state.countdown <= -0.9) state.phase = 'race';
    // rivals creep on the clutch, player may rev
    if (state.countdown <= 0) stepRace(dt);
  } else if (state.phase === 'race') {
    stepRace(dt);
  } else if (state.phase === 'results') {
    // victory lap at parade speed behind the panel
    input.up = true; input.left = input.right = input.down = false;
    stepRace(dt * 0.55);
    input.up = false;
  }

  if (state.phase === 'menu') {
    if (!state.road) setupRound(0);
    drawMenu(ctx, state, W, H);
  } else {
    renderRace(ctx, state, W, H);
    if (state.phase !== 'results') drawHud(ctx, state, W, H);
    if (state.phase === 'countdown') drawCountdown(ctx, state, W, H);
    if (state.phase === 'results') drawResults(ctx, state, W, H);
  }
  audio.update(state.player.speed / MAX_SPEED, state.player.drifting,
    state.phase === 'race' || state.phase === 'countdown');
}

// ---- input: keyboard and mouse -------------------------------------------
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'drift', ShiftLeft: 'drift', ShiftRight: 'drift', KeyN: 'nitro',
};
window.addEventListener('keydown', e => {
  if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'Enter') {
    audio.ensure();
    if (state.phase === 'menu') startRace();
    else if (state.phase === 'results') {
      if (state.round >= CIRCUITS.length - 1) {
        for (const r of state.racers) r.points = 0;
        state.round = 0; setupRound(0); state.phase = 'menu';
      } else { state.round += 1; startRace(); }
    }
  }
  if (state.phase === 'menu' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    state.round = (state.round + (e.code === 'ArrowRight' ? 1 : CIRCUITS.length - 1))
      % CIRCUITS.length;
    setupRound(state.round);
  }
  if (e.code === 'KeyR' && state.phase !== 'menu') startRace();
  if (e.code === 'Escape') { state.phase = 'menu'; setupRound(state.round); }
});
window.addEventListener('keyup', e => {
  if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false;
});
let mouseSteer = 0;
canvas.addEventListener('pointermove', e => {
  const rect = canvas.getBoundingClientRect();
  mouseSteer = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
  if (state.phase === 'race' && e.buttons) {
    input.left = mouseSteer < -0.18; input.right = mouseSteer > 0.18;
  }
});
canvas.addEventListener('pointerdown', e => {
  audio.ensure();
  if (state.phase === 'menu') startRace();
  else if (state.phase === 'race') { input.up = true; input.drift = e.shiftKey; }
});
window.addEventListener('pointerup', () => {
  if (state.phase === 'race') { input.up = false; input.left = input.right = false; }
});

// ---- deterministic staged scenes for screenshots --------------------------
// ?scene=cover|menu|drift|finish renders one real frame of the game's own
// code in a staged race moment; normal play never uses these.
function stageScene(name) {
  setupRound(name === 'finish' ? 3 : 0);
  if (name === 'menu') { state.phase = 'menu'; drawMenu(ctx, state, W, H); return; }
  state.phase = 'race';
  const lapLen = state.road.trackLength;
  const p = state.player;
  if (name === 'cover') {
    // Lap 2, P4, flat out in VOSS's slipstream, gantry ahead.
    p.total = lapLen + 292 * SEGMENT_LENGTH; p.lap = 2; p.speed = MAX_SPEED * 0.92;
    p.x = -0.18; p.slip = 0.78; p.lapTime = 68.4; p.bestLap = 72.9;
    state.nitro = 0.64; state.raceTime = 141.2;
    const ahead = [1, 2, 3], behind = [4, 5, 6, 7, 8, 9, 10, 11];
    ahead.forEach((idx, i) => {
      const r = state.racers[idx];
      r.total = p.total + 2700 + i * 2100; r.x = [-0.18, 0.38, -0.55][i];
      r.speed = MAX_SPEED * 0.90; r.lap = 2; r.lapTime = 67 + i;
    });
    behind.forEach((idx, i) => {
      const r = state.racers[idx];
      r.total = p.total - 4200 - i * 3800; r.x = i % 2 ? 0.4 : -0.4;
      r.speed = MAX_SPEED * 0.88; r.lap = 2;
    });
  } else if (name === 'drift') {
    // Mid-hairpin drift, boost charging, chain x3, rival alongside.
    p.total = 116 * SEGMENT_LENGTH; p.lap = 1; p.speed = MAX_SPEED * 0.58;
    p.x = 0.30; p.drift = 0.82; p.drifting = true; p.steer = 1;
    p.lapTime = 38.6; state.driftChain = 3; state.nitro = 0.41;
    state.raceTime = 38.6;
    state.racers.forEach((r, i) => {
      if (r === p) return;
      r.total = p.total + (i < 5 ? 1700 + i * 2100 : -3600 - (i - 5) * 3400);
      r.x = i === 1 ? -0.55 : (i % 2 ? 0.38 : -0.42);
      r.speed = MAX_SPEED * 0.60; r.lap = 1;
    });
    state.racers[1].total = p.total + 3100;
    state.racers[1].x = -0.38;
  } else if (name === 'finish') {
    // Final round result: podium, classification, cup points.
    state.phase = 'results'; state.raceTime = 274.8;
    const orderIdx = [0, 1, 3, 2, 5, 4, 6, 8, 7, 9, 10, 11];
    orderIdx.forEach((idx, place) => {
      const r = state.racers[idx];
      r.total = lapLen * 3 - place * 5200; r.lap = 4; r.finished = place < 4;
      r.finishTime = 274.8 + place * 1.7; r.gap = place * 1.7;
      r.points = [86, 79, 71, 74, 58, 63, 47, 39, 42, 28, 19, 12][idx];
      r.speed = MAX_SPEED * 0.4; r.x = (place % 3 - 1) * 0.4;
    });
    p.bestLap = 89.6; p.lapTime = 91.2;
    updateGaps(state);
    state.order = orderIdx.map(i => state.racers[i]);
    state.playerPosition = 1;
    renderRace(ctx, state, W, H);
    drawResults(ctx, state, W, H);
    return;
  }
  for (const r of state.racers)
    r.z = ((r.total % lapLen) + lapLen) % lapLen;
  state.position = ((p.total % lapLen) + lapLen) % lapLen;
  state.time = 42.5;
  updateGaps(state);
  if (name === 'cover') { p.slipTarget = state.racers[1]; }
  renderRace(ctx, state, W, H);
  drawHud(ctx, state, W, H);
}

const scene = new URLSearchParams(location.search).get('scene');
if (scene) stageScene(scene);
else { setupRound(0); requestAnimationFrame(frame); }

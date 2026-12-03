// The Aurora Cup: four rounds, points for the top ten, a trophy at the end.
// Menu, countdown, results and podium screens live here.
import { CIRCUITS, circuitOutline } from './tracks.js';
import { POINTS, SILHOUETTES } from './cars.js';
import { drawSky } from './render-road.js';
import { drawCar } from './render-cars.js';
import { fmtTime } from './hud.js';

export function awardPoints(order) {
  order.forEach((r, i) => { r.points += POINTS[i] || 0; r.lastPlace = i + 1; });
}

export function standings(racers) {
  return [...racers].sort((a, b) => b.points - a.points || (a.lastPlace || 99) - (b.lastPlace || 99));
}

function panel(ctx, x, y, w, h, alpha = 0.66) {
  ctx.fillStyle = `rgba(5,11,22,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,235,0.30)'; ctx.lineWidth = 1; ctx.stroke();
}

export function drawMenu(ctx, state, width, height) {
  drawSky(ctx, width, height, CIRCUITS[0], state.time * 6, state.time, 0.935);
  ctx.fillStyle = '#071426'; ctx.fillRect(0, height * 0.52, width, height * 0.48);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb03a'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('THE AURORA CUP · FOUR ROUNDS UNDER THE NORTHERN LIGHTS', width / 2, 52);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(57,242,192,0.45)'; ctx.shadowBlur = 34;
  ctx.fillText('AURORA APEX', width / 2, 128);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#bfe9ff'; ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('4 Circuits · 12 Racers · 3 Laps · Drift-Boost + Slipstream + Nitro', width / 2, 190);

  // circuit cards with real outlines
  const cardW = 284, cardH = 252, gap = 18;
  const startX = width / 2 - (cardW * 4 + gap * 3) / 2;
  CIRCUITS.forEach((circuit, i) => {
    const x = startX + i * (cardW + gap), y = 232;
    const selected = i === state.round;
    panel(ctx, x, y, cardW, cardH, selected ? 0.82 : 0.6);
    if (selected) {
      ctx.strokeStyle = circuit.accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, cardW, cardH, 14); ctx.stroke();
    }
    ctx.fillStyle = circuit.accent; ctx.font = '900 23px system-ui, sans-serif';
    ctx.fillText(circuit.name, x + cardW / 2, y + 34);
    ctx.fillStyle = '#9fb8cc'; ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(circuit.place, x + cardW / 2, y + 60);
    const pts = circuitOutline(circuit);
    ctx.strokeStyle = '#e8f2fa'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, j) => {
      const px = x + 34 + p[0] * (cardW - 68), py = y + 82 + p[1] * 96;
      j === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    });
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = '#e8f2fa'; ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(`${circuit.laps} laps · ${circuit.corners} corners · ${circuit.lengthKm}`, x + cardW / 2, y + 202);
    ctx.fillStyle = '#9fb8cc'; ctx.font = '700 14px system-ui, sans-serif';
    ctx.fillText(`par lap ${circuit.par}`, x + cardW / 2, y + 226);
  });

  // the field, four silhouettes
  const fy = 516;
  panel(ctx, width / 2 - 598, fy, 1196, 118);
  ctx.fillStyle = '#9fd8f2'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText('THE FIELD — 12 RACERS, 4 SILHOUETTES: DART · WEDGE · HAMMER · NEEDLE', width / 2, fy + 24);
  state.racers.forEach((r, i) => {
    const cx = width / 2 - 540 + i * 98;
    drawCar(ctx, r, cx, fy + 104, 84, {});
    ctx.fillStyle = r === state.player ? '#ffd88a' : '#c8dcea';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(r.name, cx, fy + 112 - 0);
  });
  ctx.fillStyle = '#ffffff'; ctx.font = '900 24px system-ui, sans-serif';
  ctx.fillText('ENTER — START RACE      ← → STEER · ↑ THROTTLE · ↓ BRAKE · SPACE DRIFT · N NITRO', width / 2, height - 34);
}

export function drawCountdown(ctx, state, width, height) {
  const n = Math.ceil(state.countdown);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // five-light start gantry readout
  const lit = state.countdown > 0 ? 6 - n : 5;
  panel(ctx, width / 2 - 190, height * 0.20, 380, 92, 0.78);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = state.countdown <= 0 ? '#39f2c0' : (i < lit ? '#ff2d4d' : '#26344a');
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = i < lit || state.countdown <= 0 ? 22 : 0;
    ctx.beginPath(); ctx.arc(width / 2 - 128 + i * 64, height * 0.20 + 46, 24, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff'; ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 20;
  ctx.fillText(state.countdown > 0 ? String(n) : 'GO!', width / 2, height * 0.44);
  ctx.shadowBlur = 0;
  ctx.font = '800 22px system-ui, sans-serif'; ctx.fillStyle = '#bfe9ff';
  ctx.fillText(`${state.circuit.name} — ${state.circuit.laps} LAPS · YOU START P8 OF 12`, width / 2, height * 0.44 + 66);
}

export function drawResults(ctx, state, width, height) {
  ctx.fillStyle = 'rgba(4,9,18,0.94)'; ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const finalRound = state.round >= CIRCUITS.length - 1;
  ctx.fillStyle = '#ffb03a'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(finalRound ? 'AURORA CUP · FINAL STANDINGS' : `ROUND ${state.round + 1} OF 4 · ${state.circuit.name}`, width / 2, 54);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 58px system-ui, sans-serif';
  ctx.fillText(finalRound ? 'CHAMPION CROWNED' : 'RACE RESULT', width / 2, 108);

  // podium: top three cars on steps
  const order = state.order;
  const steps = [[1, 0.30], [0, 0.50], [2, 0.70]];
  const baseY = 390;
  for (const [idx, fx] of steps) {
    const r = order[idx]; if (!r) continue;
    const cx = width * fx, stepH = idx === 0 ? 92 : idx === 1 ? 62 : 42;
    ctx.fillStyle = idx === 0 ? '#8a6a1f' : '#22344c';
    ctx.beginPath(); ctx.roundRect(cx - 118, baseY - stepH, 236, stepH, 8); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(`P${idx + 1}`, cx, baseY - stepH / 2);
    const carW = idx === 0 ? 236 : 196;
    drawCar(ctx, r, cx, baseY - stepH - 6, carW, { trails: idx === 0, trailLen: 0.3 });
    ctx.fillStyle = r === state.player ? '#ffd88a' : '#e8f2fa';
    ctx.font = '900 21px system-ui, sans-serif';
    ctx.fillText(`${r.name} · ${SILHOUETTES[r.car].name}`, cx, baseY - stepH - 14 - carW * 0.58);
  }

  // full classification + cup points
  const table = finalRound ? standings(state.racers) : order;
  panel(ctx, width / 2 - 430, 404, 860, 254);
  table.forEach((r, i) => {
    const col = i < 6 ? 0 : 1, row = i % 6;
    const x = width / 2 - 398 + col * 428, y = 432 + row * 38;
    ctx.fillStyle = r.paint;
    ctx.beginPath(); ctx.roundRect(x, y - 11, 8, 22, 3); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = r === state.player ? '#ffd88a' : '#e8f2fa';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(`${i + 1}. ${r.name}`, x + 20, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9fb8cc'; ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(finalRound ? `${r.points} pts`
      : `${i === 0 ? fmtTime(state.raceTime) : '+' + r.gap.toFixed(1)} · ${r.points} pts`,
      x + 392, y);
    ctx.textAlign = 'center';
  });
  ctx.fillStyle = '#ffffff'; ctx.font = '900 23px system-ui, sans-serif';
  ctx.fillText(finalRound ? 'ENTER — NEW CUP' : `ENTER — ROUND ${state.round + 2}: ${CIRCUITS[state.round + 1].name}`,
    width / 2, height - 30);
}

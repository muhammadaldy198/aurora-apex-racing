// Race HUD: timing tower, lap and speed readouts, circuit minimap with
// live dots, drift/slipstream/nitro meters. Big type, off the road.
import { kmh } from './physics.js';
import { circuitOutline } from './tracks.js';

export function fmtTime(t) {
  if (!isFinite(t) || t <= 0) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(5,11,22,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,235,0.28)'; ctx.lineWidth = 1; ctx.stroke();
}

export function drawTimingTower(ctx, state, x, y, w) {
  const rowH = 27;
  panel(ctx, x, y, w, rowH * 12 + 40);
  ctx.fillStyle = '#9fd8f2'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(`${state.circuit.name} · LAP ${Math.min(state.player.lap, state.circuit.laps)}/${state.circuit.laps}`, x + 12, y + 19);
  state.order.forEach((r, i) => {
    const ry = y + 40 + i * rowH;
    if (r === state.player) {
      ctx.fillStyle = 'rgba(255,176,58,0.22)';
      ctx.beginPath(); ctx.roundRect(x + 5, ry + 2, w - 10, rowH - 4, 7); ctx.fill();
    }
    ctx.fillStyle = r.paint;
    ctx.beginPath(); ctx.roundRect(x + 12, ry + 7, 7, rowH - 14, 3); ctx.fill();
    ctx.fillStyle = r === state.player ? '#ffd88a' : '#e8f2fa';
    ctx.font = `800 15px system-ui, sans-serif`;
    ctx.fillText(`${i + 1}`, x + 27, ry + rowH / 2);
    ctx.font = `700 14px system-ui, sans-serif`;
    ctx.fillText(r.name, x + 52, ry + rowH / 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fb8cc'; ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(i === 0 ? 'LEADER' : `+${r.gap.toFixed(1)}`, x + w - 12, ry + rowH / 2);
    ctx.textAlign = 'left';
  });
}

export function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h);
  const pts = circuitOutline(state.circuit);
  const pad = 20;
  const px = p => x + pad + p[0] * (w - pad * 2);
  const py = p => y + pad + 8 + p[1] * (h - pad * 2 - 14);
  ctx.strokeStyle = 'rgba(150,200,235,0.9)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p)));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#0a1626'; ctx.lineWidth = 2; ctx.stroke();
  // start/finish tick
  ctx.fillStyle = '#f4f7fa';
  ctx.fillRect(px(pts[0]) - 2, py(pts[0]) - 8, 4, 16);
  for (const r of state.racers) {
    const frac = ((r.z / state.road.trackLength) % 1 + 1) % 1;
    const p = pts[Math.floor(frac * pts.length) % pts.length];
    ctx.fillStyle = r.paint;
    ctx.beginPath(); ctx.arc(px(p), py(p), r === state.player ? 6.5 : 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#050b16'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.fillStyle = '#9fd8f2'; ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`${state.circuit.corners} CORNERS · ${state.circuit.lengthKm}`, x + 12, y + h - 13);
}

function meter(ctx, x, y, w, label, value, color, active) {
  ctx.fillStyle = active ? '#ffffff' : '#9fb8cc';
  ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  ctx.fillStyle = 'rgba(20,34,52,0.9)';
  ctx.beginPath(); ctx.roundRect(x + 92, y - 6, w, 12, 6); ctx.fill();
  if (value > 0.01) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + 92, y - 6, w * Math.min(1, value), 12, 6); ctx.fill();
  }
}

export function drawHud(ctx, state, width, height) {
  const p = state.player;
  drawTimingTower(ctx, state, 18, 18, 218);
  drawMinimap(ctx, state, width - 236, 18, 218, 178);

  // position + lap, top centre
  panel(ctx, width / 2 - 168, 18, 336, 74);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffb03a'; ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText(`P${state.playerPosition}`, width / 2 - 92, 56);
  ctx.fillStyle = '#5f7d94'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('/ 12', width / 2 - 38, 62);
  ctx.fillStyle = '#e8f2fa'; ctx.font = '900 34px system-ui, sans-serif';
  ctx.fillText(`LAP ${Math.min(p.lap, state.circuit.laps)}/${state.circuit.laps}`, width / 2 + 78, 56);

  // speed readout, bottom right, huge
  panel(ctx, width - 252, height - 168, 234, 150);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff'; ctx.font = '900 76px system-ui, sans-serif';
  ctx.fillText(String(kmh(p.speed)), width - 84, height - 112);
  ctx.fillStyle = '#ffb03a'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('km/h', width - 36, height - 96);
  ctx.fillStyle = '#9fb8cc'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`LAP ${fmtTime(p.lapTime)}   BEST ${fmtTime(p.bestLap)}`, width - 36, height - 52);
  // rev bar
  const rev = Math.min(1, p.speed / (200 * 62) * 1.06);
  ctx.fillStyle = 'rgba(20,34,52,0.9)';
  ctx.beginPath(); ctx.roundRect(width - 232, height - 40, 196, 10, 5); ctx.fill();
  ctx.fillStyle = rev > 0.88 ? '#ff4d6d' : '#39f2c0';
  ctx.beginPath(); ctx.roundRect(width - 232, height - 40, 196 * rev, 10, 5); ctx.fill();

  // meters, bottom left
  panel(ctx, 18, height - 132, 300, 114);
  meter(ctx, 36, height - 104, 172, 'DRIFT BOOST', Math.max(p.drift, p.boost), '#ffb03a', p.drifting);
  meter(ctx, 36, height - 76, 172, 'SLIPSTREAM', p.slip, '#5cc8ff', !!p.slipTarget);
  meter(ctx, 36, height - 48, 172, 'NITRO  [N]', state.nitro, '#c084fc', p.nitroOn);
  if (state.driftChain > 1) {
    ctx.fillStyle = '#ffd88a'; ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`DRIFT CHAIN ×${state.driftChain}`, 36, height - 140);
  }
  if (p.slipTarget) {
    panel(ctx, width / 2 - 150, height - 262, 300, 38, 0.72);
    ctx.fillStyle = '#bfe9ff'; ctx.font = '900 18px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`SLIPSTREAM — ${p.slipTarget.name}`, width / 2, height - 242);
  }
  if (p.offroad && p.speed > 2000) {
    ctx.fillStyle = '#ff8fa3'; ctx.font = '900 18px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('OFF TRACK — GRIP LOST', width / 2, 118);
  }
  if (state.flashTime > 0 && state.flash) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.flashTime);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 54px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 18;
    ctx.fillText(state.flash, width / 2, height * 0.30);
    ctx.restore();
  }
}

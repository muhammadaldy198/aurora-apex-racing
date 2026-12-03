// Cars drawn as layered silhouettes: tyres, diffuser, body, cabin, wing,
// light bar and number roundel. Four shapes, twelve liveries.
import { SILHOUETTES } from './cars.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

export function drawCar(ctx, racer, cx, baseY, w, opts = {}) {
  const spec = SILHOUETTES[racer.car];
  const h = w * 0.46;
  const lean = (opts.steer || 0) * w * 0.035 + (racer.drifting ? (opts.steer || 1) * w * 0.05 : 0);
  ctx.save();
  ctx.translate(cx, baseY);
  if (opts.angle) ctx.rotate(opts.angle);

  // contact shadow + light pool
  ctx.fillStyle = 'rgba(2,6,16,0.55)';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.02, w * 0.56, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  const glow = ctx.createRadialGradient(0, -h * 0.1, 2, 0, -h * 0.1, w * 0.72);
  glow.addColorStop(0, hexA(racer.paint, 0.30)); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.ellipse(0, -h * 0.08, w * 0.72, h * 0.30, 0, 0, Math.PI * 2); ctx.fill();

  // speed trails from the rear corners
  if (opts.trails) {
    ctx.strokeStyle = hexA(racer.paint, 0.55);
    ctx.lineWidth = Math.max(1.5, w * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * w * 0.44, -h * 0.30);
      ctx.lineTo(s * w * 0.50, h * (0.55 + (opts.trailLen || 0.4)));
      ctx.stroke();
    }
  }

  // tyres
  ctx.fillStyle = '#0a0d14';
  for (const s of [-1, 1]) {
    rr(ctx, s * w * 0.50 - w * 0.085, -h * 0.42, w * 0.17, h * 0.44, w * 0.05); ctx.fill();
    ctx.fillStyle = '#232b3a';
    rr(ctx, s * w * 0.50 - w * 0.055, -h * 0.36, w * 0.11, h * 0.30, w * 0.04); ctx.fill();
    ctx.fillStyle = '#0a0d14';
  }

  // diffuser with fins
  ctx.fillStyle = '#10151f';
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, -h * 0.06); ctx.lineTo(w * 0.44, -h * 0.06);
  ctx.lineTo(w * 0.38, -h * 0.30); ctx.lineTo(-w * 0.38, -h * 0.30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,190,220,0.35)'; ctx.lineWidth = Math.max(1, w * 0.008);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * w * 0.15, -h * 0.08); ctx.lineTo(i * w * 0.13, -h * 0.28); ctx.stroke();
  }

  // body shell
  const body = ctx.createLinearGradient(0, -h, 0, 0);
  body.addColorStop(0, lighten(racer.paint, 0.35));
  body.addColorStop(0.55, racer.paint);
  body.addColorStop(1, darken(racer.paint, 0.38));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-w * 0.50, -h * 0.24);
  ctx.quadraticCurveTo(-w * 0.52, -h * 0.62, -w * 0.34, -h * 0.70);
  ctx.lineTo(-w * spec.cabin * 0.62 + lean, -h * 0.78);
  ctx.lineTo(w * spec.cabin * 0.62 + lean, -h * 0.78);
  ctx.quadraticCurveTo(w * 0.52, -h * 0.62, w * 0.50, -h * 0.24);
  ctx.quadraticCurveTo(0, -h * 0.12, -w * 0.50, -h * 0.24);
  ctx.closePath(); ctx.fill();

  // centre stripe + trim band
  ctx.fillStyle = racer.trim;
  ctx.beginPath();
  ctx.moveTo(-w * 0.09 + lean * 0.6, -h * 0.80); ctx.lineTo(w * 0.09 + lean * 0.6, -h * 0.80);
  ctx.lineTo(w * 0.13, -h * 0.26); ctx.lineTo(-w * 0.13, -h * 0.26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(8,12,20,0.85)';
  rr(ctx, -w * 0.50, -h * 0.34, w, h * 0.09, h * 0.04); ctx.fill();

  // cabin glass with aurora reflection
  const glass = ctx.createLinearGradient(-w * 0.3, -h, w * 0.3, -h * 0.6);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(0.45, '#1d3a5c'); glass.addColorStop(1, '#0a1626');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-w * spec.cabin * 0.58 + lean, -h * 0.76);
  ctx.quadraticCurveTo(lean, -h * 1.04, w * spec.cabin * 0.58 + lean, -h * 0.76);
  ctx.quadraticCurveTo(lean, -h * 0.66, -w * spec.cabin * 0.58 + lean, -h * 0.76);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(190,240,255,0.5)'; ctx.lineWidth = Math.max(1, w * 0.01);
  ctx.beginPath();
  ctx.moveTo(-w * spec.cabin * 0.4 + lean, -h * 0.80);
  ctx.quadraticCurveTo(lean, -h * 0.98, w * spec.cabin * 0.34 + lean, -h * 0.82);
  ctx.stroke();

  // rear wing on two pylons, width by silhouette
  const wingW = w * (0.62 + spec.wing * 0.42);
  ctx.fillStyle = '#0d1220';
  for (const s of [-1, 1]) ctx.fillRect(s * w * 0.16 - w * 0.025 + lean, -h * 1.02, w * 0.05, h * 0.26);
  const wing = ctx.createLinearGradient(0, -h * 1.14, 0, -h * 0.96);
  wing.addColorStop(0, lighten(racer.paint, 0.2)); wing.addColorStop(1, darken(racer.paint, 0.3));
  ctx.fillStyle = wing;
  rr(ctx, -wingW / 2 + lean, -h * 1.13, wingW, h * 0.15, h * 0.05); ctx.fill();
  ctx.fillStyle = racer.trim;
  for (const s of [-1, 1]) rr(ctx, s * wingW / 2 - w * 0.035 + lean, -h * 1.20, w * 0.07, h * 0.30, h * 0.03), ctx.fill();

  // full-width light bar, brighter under braking
  const brake = opts.braking ? 1 : 0.55;
  ctx.save();
  ctx.shadowColor = '#ff2d4d'; ctx.shadowBlur = w * 0.09 * brake;
  ctx.fillStyle = opts.braking ? '#ff5c74' : '#e0112f';
  rr(ctx, -w * 0.42, -h * 0.50, w * 0.84, h * 0.075, h * 0.04); ctx.fill();
  ctx.restore();

  // number roundel
  if (w > 54) {
    ctx.fillStyle = '#f4f7fa';
    ctx.beginPath(); ctx.arc(lean * 0.6, -h * 0.62, w * 0.085, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10151f';
    ctx.font = `800 ${Math.round(w * 0.11)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String((racer.gridSlot ?? 0) + 1), lean * 0.6, -h * 0.61);
  }

  // exhaust flames on boost
  if (opts.boost) {
    for (const s of [-1, 1]) {
      const fl = ctx.createLinearGradient(0, -h * 0.14, 0, h * 0.55);
      fl.addColorStop(0, 'rgba(190,240,255,0.95)');
      fl.addColorStop(0.4, 'rgba(92,200,255,0.75)');
      fl.addColorStop(1, 'rgba(92,200,255,0)');
      ctx.fillStyle = fl;
      ctx.beginPath();
      ctx.moveTo(s * w * 0.20 - w * 0.05, -h * 0.16);
      ctx.lineTo(s * w * 0.20 + w * 0.05, -h * 0.16);
      ctx.lineTo(s * w * 0.20, h * (0.4 + Math.random() * 0.25));
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt))));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export function lighten(hex, amt) { return shade(hex, amt); }
export function darken(hex, amt) { return shade(hex, -amt); }

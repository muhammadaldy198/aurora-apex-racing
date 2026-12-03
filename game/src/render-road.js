// Pseudo-3D road renderer: projected segments, aurora sky, layered
// mountains, floodlit roadside, the start gantry and the chequered line.
import {
  SEGMENT_LENGTH, ROAD_WIDTH, LANES, DRAW_DISTANCE,
  CAMERA_HEIGHT, CAMERA_DEPTH, FOG_DENSITY, findSegment,
} from './tracks.js';
import { drawCar, hexA } from './render-cars.js';

export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + p.screen.scale * p.camera.x * width / 2);
  p.screen.y = Math.round(height / 2 - p.screen.scale * p.camera.y * height / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * width / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function drawSky(ctx, w, h, circuit, skyOffset, time, moonX = 0.705) {
  const horizon = h * 0.52;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, circuit.sky[0]);
  sky.addColorStop(0.62, circuit.sky[1]);
  sky.addColorStop(1, circuit.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizon + 2);

  // stars, fixed seed so screenshots are stable
  ctx.fillStyle = 'rgba(230,245,255,0.85)';
  for (let i = 0; i < 130; i++) {
    const sx = ((i * 733) % 1280) / 1280 * w;
    const sy = ((i * 389) % 360) / 720 * h;
    const tw = 0.5 + 0.5 * Math.sin(time * 1.7 + i);
    ctx.globalAlpha = 0.25 + tw * 0.6;
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2.4 : 1.4, i % 9 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;

  // aurora ribbons
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    const baseY = h * (0.10 + band * 0.075);
    for (let x = 0; x <= w; x += 16) {
      const y = baseY + Math.sin(x / w * 5.2 + band * 1.7 + time * 0.22) * h * 0.045
        + Math.sin(x / w * 11 + band) * h * 0.014;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    for (let x = w; x >= 0; x -= 16) {
      const y = baseY + h * (0.10 - band * 0.018)
        + Math.sin(x / w * 5.2 + band * 1.7 + time * 0.22) * h * 0.045;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, baseY - h * 0.04, 0, baseY + h * 0.13);
    grad.addColorStop(0, hexA(circuit.aurora, 0.34 - band * 0.08));
    grad.addColorStop(1, hexA(circuit.aurora, 0));
    ctx.fillStyle = grad; ctx.fill();
  }

  // moon with halo
  const mx = w * moonX, my = h * 0.13, mr = h * 0.045;
  const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4.2);
  halo.addColorStop(0, 'rgba(220,240,255,0.35)'); halo.addColorStop(1, 'rgba(220,240,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, mr * 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#eef6ff'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(170,195,220,0.55)';
  ctx.beginPath(); ctx.arc(mx - mr * 0.3, my + mr * 0.18, mr * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + mr * 0.34, my - mr * 0.3, mr * 0.14, 0, Math.PI * 2); ctx.fill();

  drawMountains(ctx, w, horizon, skyOffset, '#0d2138', 0.16, 7);
  drawMountains(ctx, w, horizon, skyOffset * 1.7, '#081728', 0.10, 11);
}

function drawMountains(ctx, w, horizon, offset, color, amp, peaks) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, horizon);
  for (let i = 0; i <= peaks * 2; i++) {
    const x = (i / (peaks * 2)) * w * 1.2 - (offset % (w * 0.2));
    const y = horizon - (i % 2 === 0 ? amp : amp * 0.42) * horizon
      * (0.75 + ((i * 37) % 10) / 22);
    ctx.lineTo(x, y);
    if (i % 2 === 0) { // snow cap
      ctx.lineTo(x + w * 0.012, y + horizon * 0.028);
      ctx.lineTo(x - w * 0.012, y + horizon * 0.028);
      ctx.lineTo(x, y);
    }
  }
  ctx.lineTo(w, horizon); ctx.closePath(); ctx.fill();
}

function drawSprite(ctx, sprite, roadHalfW, destX, destY, width, circuit) {
  const size = roadHalfW * 0.52;
  if (sprite.kind === 'lamp') {
    const poleH = size * 1.55;
    ctx.strokeStyle = '#1b2a3d'; ctx.lineWidth = Math.max(1, size * 0.035);
    ctx.beginPath(); ctx.moveTo(destX, destY); ctx.lineTo(destX, destY - poleH); ctx.stroke();
    const dir = sprite.offset < 0 ? 1 : -1;
    ctx.beginPath(); ctx.moveTo(destX, destY - poleH);
    ctx.lineTo(destX + dir * size * 0.34, destY - poleH + size * 0.05); ctx.stroke();
    const lx = destX + dir * size * 0.36, ly = destY - poleH + size * 0.06;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, size * 0.34);
    glow.addColorStop(0, 'rgba(255,224,160,0.5)'); glow.addColorStop(1, 'rgba(255,224,160,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, size * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.2, size * 0.045), 0, Math.PI * 2); ctx.fill();
  } else if (sprite.kind === 'pine') {
    const treeH = size * 2.3;
    ctx.fillStyle = '#0a1f22';
    ctx.fillRect(destX - size * 0.035, destY - treeH * 0.18, size * 0.07, treeH * 0.18);
    for (let tier = 0; tier < 3; tier++) {
      const tw = size * (0.78 - tier * 0.2), ty = destY - treeH * (0.14 + tier * 0.27);
      ctx.fillStyle = tier === 2 ? '#123a36' : '#0d2c2e';
      ctx.beginPath();
      ctx.moveTo(destX - tw / 2, ty); ctx.lineTo(destX + tw / 2, ty);
      ctx.lineTo(destX, ty - treeH * 0.34); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(220,240,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(destX - size * 0.09, destY - treeH * 0.94);
    ctx.lineTo(destX + size * 0.09, destY - treeH * 0.94);
    ctx.lineTo(destX, destY - treeH * 1.02); ctx.closePath(); ctx.fill();
  } else if (sprite.kind === 'board') {
    const bw = size * 1.5, bh = size * 0.62;
    ctx.fillStyle = '#101a29';
    ctx.fillRect(destX - bw * 0.36, destY - bh * 0.55, size * 0.07, bh * 0.55);
    ctx.fillRect(destX + bw * 0.30, destY - bh * 0.55, size * 0.07, bh * 0.55);
    ctx.fillStyle = '#0b1524';
    ctx.beginPath(); ctx.roundRect(destX - bw / 2, destY - bh * 1.5, bw, bh, size * 0.05); ctx.fill();
    ctx.strokeStyle = sprite.accent || circuit.accent; ctx.lineWidth = Math.max(1, size * 0.03);
    ctx.stroke();
    if (bw > 46) {
      ctx.fillStyle = '#f4f7fa'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(bh * 0.34)}px system-ui, sans-serif`;
      ctx.fillText('AURORA APEX', destX, destY - bh * 1.18);
      ctx.fillStyle = sprite.accent || circuit.accent;
      ctx.font = `700 ${Math.round(bh * 0.24)}px system-ui, sans-serif`;
      ctx.fillText('12 RACERS · 3 LAPS', destX, destY - bh * 0.82);
    }
  } else if (sprite.kind === 'rock') {
    ctx.fillStyle = '#16232f';
    ctx.beginPath();
    ctx.moveTo(destX - size * 0.5, destY);
    ctx.lineTo(destX - size * 0.22, destY - size * 0.62);
    ctx.lineTo(destX + size * 0.18, destY - size * 0.8);
    ctx.lineTo(destX + size * 0.52, destY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(220,240,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(destX - size * 0.05, destY - size * 0.68);
    ctx.lineTo(destX + size * 0.18, destY - size * 0.8);
    ctx.lineTo(destX + size * 0.3, destY - size * 0.55);
    ctx.closePath(); ctx.fill();
  }
}

function drawGantry(ctx, seg, width, circuit, label) {
  const x1 = seg.p1.screen.x, y1 = seg.p1.screen.y;
  const w1 = Math.min(seg.p1.screen.w, 330);
  const topY = y1 - w1 * 1.05;
  ctx.fillStyle = '#0d1626';
  ctx.fillRect(x1 - w1 * 1.22, topY, Math.max(2, w1 * 0.07), y1 - topY);
  ctx.fillRect(x1 + w1 * 1.15, topY, Math.max(2, w1 * 0.07), y1 - topY);
  ctx.fillStyle = '#0a1322';
  ctx.beginPath();
  ctx.roundRect(x1 - w1 * 1.26, topY - w1 * 0.30, w1 * 2.52, w1 * 0.32, w1 * 0.04);
  ctx.fill();
  ctx.strokeStyle = circuit.accent; ctx.lineWidth = Math.max(1.5, w1 * 0.018); ctx.stroke();
  // chequer strip under the banner
  const sq = w1 * 2.52 / 24;
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = i % 2 ? '#0a0d14' : '#f4f7fa';
    ctx.fillRect(x1 - w1 * 1.26 + i * sq, topY + w1 * 0.02, sq, w1 * 0.07);
  }
  if (w1 > 60) {
    ctx.fillStyle = '#f4f7fa'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(w1 * 0.20)}px system-ui, sans-serif`;
    ctx.fillText(label, x1, topY - w1 * 0.14);
  }
}

export function renderRace(ctx, state, width, height) {
  const { road, circuit, player } = state;
  const baseSegment = findSegment(road, state.position);
  const basePct = (state.position % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = findSegment(road, state.position + PLAYER_Z);
  const playerPct = ((state.position + PLAYER_Z) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerY = playerSegment.p1.world.y
    + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPct;
  const maxY = height;

  drawSky(ctx, width, height, circuit, state.skyOffset, state.time);

  // place rivals into their segments for this frame
  for (const seg of road.segments) seg.cars.length = 0;
  for (const r of state.racers) {
    if (r === player) continue;
    findSegment(road, r.z).cars.push(r);
  }

  let x = 0, dx = -(baseSegment.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = road.segments[(baseSegment.index + n) % road.segments.length];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = Math.exp(-FOG_DENSITY * Math.pow(n / DRAW_DISTANCE, 2) * 2.2);
    seg.clip = maxY;
    const camZ = state.position - (seg.looped ? road.trackLength : 0);
    project(seg.p1, player.x * ROAD_WIDTH - x, playerY + CAMERA_HEIGHT, camZ, width, height);
    project(seg.p2, player.x * ROAD_WIDTH - x - dx, playerY + CAMERA_HEIGHT, camZ, width, height);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y
      || seg.p2.screen.y >= maxY) continue;
    drawn.push(seg);
  }

  // far to near so nearer road, sprites and cars paint over
  for (let i = drawn.length - 1; i >= 0; i--) {
    const seg = drawn[i];
    const c = seg.color;
    const r1 = seg.p1.screen.w / 7, r2 = seg.p2.screen.w / 7;
    const l1 = seg.p1.screen.w / 34, l2 = seg.p2.screen.w / 34;
    // ground
    ctx.fillStyle = circuit.ground[c];
    ctx.fillRect(0, seg.p2.screen.y, width, seg.p1.screen.y - seg.p2.screen.y);
    // rumble strips in circuit accent / white
    polygon(ctx, seg.p1.screen.x - seg.p1.screen.w - r1, seg.p1.screen.y,
      seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x - seg.p2.screen.w - r2, seg.p2.screen.y,
      c ? '#f4f7fa' : circuit.accent);
    polygon(ctx, seg.p1.screen.x + seg.p1.screen.w + r1, seg.p1.screen.y,
      seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x + seg.p2.screen.w + r2, seg.p2.screen.y,
      c ? '#f4f7fa' : circuit.accent);
    // asphalt with a subtle two-tone
    polygon(ctx, seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y,
      c ? '#2a3242' : '#252d3c');
    // lane lines
    if (c) {
      const laneW1 = seg.p1.screen.w * 2 / LANES, laneW2 = seg.p2.screen.w * 2 / LANES;
      let lx1 = seg.p1.screen.x - seg.p1.screen.w + laneW1;
      let lx2 = seg.p2.screen.x - seg.p2.screen.w + laneW2;
      for (let lane = 1; lane < LANES; lane++) {
        polygon(ctx, lx1 - l1 / 2, seg.p1.screen.y, lx1 + l1 / 2, seg.p1.screen.y,
          lx2 + l2 / 2, seg.p2.screen.y, lx2 - l2 / 2, seg.p2.screen.y,
          'rgba(220,235,250,0.75)');
        lx1 += laneW1; lx2 += laneW2;
      }
    }
    // start/finish chequer band on segment 0..2
    if (seg.index < 3) {
      const cols = 12, cw1 = seg.p1.screen.w * 2 / cols, cw2 = seg.p2.screen.w * 2 / cols;
      for (let col = 0; col < cols; col++) {
        polygon(ctx,
          seg.p1.screen.x - seg.p1.screen.w + col * cw1, seg.p1.screen.y,
          seg.p1.screen.x - seg.p1.screen.w + (col + 1) * cw1, seg.p1.screen.y,
          seg.p2.screen.x - seg.p2.screen.w + (col + 1) * cw2, seg.p2.screen.y,
          seg.p2.screen.x - seg.p2.screen.w + col * cw2, seg.p2.screen.y,
          (col + seg.index) % 2 ? '#0a0d14' : '#f4f7fa');
      }
    }
    // fog
    if (seg.fog < 1) {
      ctx.fillStyle = `rgba(13,32,54,${(1 - seg.fog) * 0.82})`;
      ctx.fillRect(0, seg.p2.screen.y, width, seg.p1.screen.y - seg.p2.screen.y);
    }
    // roadside sprites
    for (const sprite of seg.sprites) {
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * sprite.offset * ROAD_WIDTH * width / 2;
      drawSprite(ctx, sprite, seg.p1.screen.w, destX, seg.p1.screen.y, width, circuit);
    }
    if (seg.index === 0 && seg.p1.screen.w < 540) drawGantry(ctx, seg, width, circuit,
      `${circuit.name} · START / FINISH`);
    // rival cars on this segment
    for (const r of seg.cars) {
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * r.x * ROAD_WIDTH * width / 2;
      const carW = seg.p1.screen.w * 0.54;
      if (carW < 4) continue;
      drawCar(ctx, r, destX, seg.p1.screen.y, carW, {
        steer: 0, braking: r.speed < state.player.speed * 0.9,
        trails: carW > 70, trailLen: 0.35,
      });
      if (carW > 86 && carW < 300) {
        ctx.fillStyle = 'rgba(6,12,22,0.72)';
        const label = `${r.name}`;
        ctx.font = `800 ${Math.min(16, Math.max(11, carW * 0.11))}px system-ui, sans-serif`;
        const tw = ctx.measureText(label).width + 14;
        ctx.beginPath();
        ctx.roundRect(destX - tw / 2, seg.p1.screen.y - carW * 0.66 - 24, tw, 24, 6);
        ctx.fill();
        ctx.fillStyle = '#f4f7fa'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, destX, seg.p1.screen.y - carW * 0.66 - 12);
      }
    }
  }

  // player car, low centre, with shake when scraping or offroad
  const bounce = (player.offroad && player.speed > 0 ? Math.sin(state.time * 47) * 3 : 0)
    + (player.scrape ? Math.sin(state.time * 61) * 4 : 0);
  const speedPct = player.speed / (SEGMENT_LENGTH * 62);
  drawCar(ctx, player, width / 2, height - height * 0.045 + bounce, width * 0.265, {
    steer: player.steer || 0,
    angle: player.drifting ? (player.steer || 1) * -0.055 : 0,
    braking: state.input.down,
    boost: player.boost > 0.05 || player.nitroOn,
    trails: speedPct > 0.55, trailLen: 0.3 + speedPct * 0.7,
  });
  // drift smoke
  if (player.drifting) {
    ctx.fillStyle = 'rgba(220,235,250,0.35)';
    for (let i = 0; i < 14; i++) {
      const px = width / 2 + (Math.random() - 0.5) * width * 0.34;
      const py = height - height * 0.05 + Math.random() * height * 0.045;
      ctx.beginPath(); ctx.arc(px, py, 6 + Math.random() * 20, 0, Math.PI * 2); ctx.fill();
    }
  }
}

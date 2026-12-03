// Four original night circuits. Each is a recipe of straights, curves and
// hills; the road builder turns a recipe into projected segments.
export const SEGMENT_LENGTH = 200;
export const RUMBLE = 3;
export const ROAD_WIDTH = 2150;
export const LANES = 3;
export const DRAW_DISTANCE = 150;
export const CAMERA_HEIGHT = 1150;
export const CAMERA_DEPTH = 0.84;
export const FOG_DENSITY = 4.2;

const S = (len, curve = 0, hill = 0) => ({ len, curve, hill });

export const CIRCUITS = [
  {
    id: 'kestrel-bay', name: 'KESTREL BAY', place: 'Aurora coast · Round 1',
    laps: 3, corners: 11, lengthKm: '4.8 km', par: '1:12.4',
    sky: ['#07142e', '#0d2b52', '#14666b'], aurora: '#39f2c0', ground: ['#0e3d42', '#08262d'],
    accent: '#ffb03a', recipe: [
      S(28), S(22, 1.6, 12), S(18, 0, 26), S(24, -2.4, -8), S(16, 0, -30),
      S(26, 3.2, 6), S(14, -1.2, 18), S(20, 0, -14), S(24, -3.6, 10),
      S(18, 1.8, -22), S(30, 0, 0), S(20, 2.6, 16), S(16, -2.0, -18),
    ],
  },
  {
    id: 'glasshouse', name: 'GLASSHOUSE RING', place: 'Botanic domes · Round 2',
    laps: 3, corners: 14, lengthKm: '5.6 km', par: '1:24.9',
    sky: ['#0b1030', '#1c2a5e', '#0f5f5c'], aurora: '#7df29a', ground: ['#11402f', '#092a21'],
    accent: '#ff7a59', recipe: [
      S(24), S(18, -3.0, 20), S(14, 2.2, -12), S(22, 0, 34), S(18, 4.0, -6),
      S(12, -1.6, -26), S(24, -2.8, 14), S(16, 0, -18), S(20, 3.4, 22),
      S(14, -4.2, -10), S(26, 1.4, 8), S(18, 0, -24),
    ],
  },
  {
    id: 'cinder-pass', name: 'CINDER PASS', place: 'Volcanic ridge · Round 3',
    laps: 3, corners: 13, lengthKm: '5.1 km', par: '1:18.7',
    sky: ['#160b26', '#33164a', '#7a2b3a'], aurora: '#ff9d5c', ground: ['#38222e', '#22141d'],
    accent: '#ffd23a', recipe: [
      S(26), S(20, 2.8, 30), S(16, -1.8, 18), S(24, -3.8, -16), S(14, 0, -34),
      S(22, 4.4, 8), S(16, -2.6, 26), S(20, 0, -12), S(18, -4.6, 12),
      S(24, 2.0, -20), S(28, 0, 6),
    ],
  },
  {
    id: 'mirror-fjord', name: 'MIRROR FJORD', place: 'Frozen inlet · Final',
    laps: 3, corners: 16, lengthKm: '6.3 km', par: '1:31.2',
    sky: ['#050f24', '#0a2a4a', '#155e75'], aurora: '#5cc8ff', ground: ['#173d4f', '#0d2836'],
    accent: '#c084fc', recipe: [
      S(30), S(18, 3.6, 14), S(14, -2.4, -18), S(22, 0, 28), S(18, -4.4, -8),
      S(14, 1.8, 22), S(24, 2.8, -26), S(16, -3.2, 10), S(20, 0, -16),
      S(18, 4.8, 18), S(14, -1.4, -22), S(26, -2.2, 6),
    ],
  },
];

function lastY(segments) {
  return segments.length ? segments[segments.length - 1].p2.world.y : 0;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n, curve, sprites: [], cars: [], fog: 0, clip: 0, looped: false,
    p1: { world: { y: lastY(segments), z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    color: Math.floor(n / RUMBLE) % 2,
  });
}

function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

export function buildRoad(circuit) {
  const segments = [];
  for (const part of circuit.recipe) {
    const startY = lastY(segments);
    const endY = startY + part.hill * 52;
    const enter = Math.floor(part.len / 3), hold = Math.floor(part.len / 3);
    const leave = part.len - enter - hold;
    for (let n = 0; n < enter; n++)
      addSegment(segments, easeInOut(0, part.curve, n / enter),
        easeInOut(startY, endY, n / part.len));
    for (let n = 0; n < hold; n++)
      addSegment(segments, part.curve, easeInOut(startY, endY, (enter + n) / part.len));
    for (let n = 0; n < leave; n++)
      addSegment(segments, easeInOut(part.curve, 0, n / leave),
        easeInOut(startY, endY, (enter + hold + n) / part.len));
  }
  // Flatten the run back to the start line so the loop closes cleanly.
  const startY = lastY(segments);
  for (let n = 0; n < 24; n++)
    addSegment(segments, 0, easeInOut(startY, 0, (n + 1) / 24));
  decorateRoadside(segments, circuit);
  return { segments, trackLength: segments.length * SEGMENT_LENGTH };
}

function decorateRoadside(segments, circuit) {
  for (let n = 0; n < segments.length; n++) {
    const seg = segments[n];
    if (n % 9 === 0) seg.sprites.push({ kind: 'lamp', offset: -1.45, accent: circuit.accent });
    if (n % 9 === 4) seg.sprites.push({ kind: 'lamp', offset: 1.45, accent: circuit.accent });
    if (n % 13 === 6) seg.sprites.push({ kind: 'pine', offset: -2.6 - (n % 5) * 0.35 });
    if (n % 17 === 9) seg.sprites.push({ kind: 'pine', offset: 2.7 + (n % 4) * 0.4 });
    if (n % 47 === 30) seg.sprites.push({ kind: 'board', offset: n % 94 < 47 ? -2.15 : 2.15, accent: circuit.accent });
    if (n % 61 === 44) seg.sprites.push({ kind: 'rock', offset: n % 122 < 61 ? 2.4 : -2.4 });
  }
}

export function findSegment(road, z) {
  const i = Math.floor(z / SEGMENT_LENGTH) % road.segments.length;
  return road.segments[(i + road.segments.length) % road.segments.length];
}

const OUTLINES = {
  'kestrel-bay': [[0.08,0.78],[0.30,0.86],[0.52,0.72],[0.58,0.50],[0.82,0.44],[0.94,0.24],[0.78,0.10],[0.55,0.18],[0.38,0.08],[0.20,0.22],[0.26,0.44],[0.08,0.58]],
  'glasshouse': [[0.10,0.70],[0.34,0.88],[0.62,0.84],[0.90,0.62],[0.84,0.34],[0.60,0.42],[0.48,0.16],[0.24,0.10],[0.08,0.34],[0.24,0.52]],
  'cinder-pass': [[0.06,0.62],[0.28,0.84],[0.56,0.78],[0.72,0.54],[0.96,0.40],[0.88,0.14],[0.62,0.20],[0.44,0.06],[0.18,0.18],[0.22,0.42]],
  'mirror-fjord': [[0.08,0.80],[0.36,0.90],[0.58,0.68],[0.44,0.46],[0.66,0.30],[0.94,0.34],[0.90,0.10],[0.58,0.08],[0.34,0.24],[0.12,0.34],[0.24,0.58]],
};

export function circuitOutline(circuit) {
  return OUTLINES[circuit.id];
}

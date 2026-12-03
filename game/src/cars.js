// The 12-car field: four silhouettes told apart by shape, not just paint.
export const SILHOUETTES = {
  dart:   { name: 'DART',   topSpeed: 1.00, accel: 1.00, grip: 1.00, wing: 0.55, cabin: 0.42 },
  wedge:  { name: 'WEDGE',  topSpeed: 1.04, accel: 0.92, grip: 0.94, wing: 0.30, cabin: 0.55 },
  hammer: { name: 'HAMMER', topSpeed: 0.97, accel: 1.10, grip: 0.98, wing: 0.80, cabin: 0.48 },
  needle: { name: 'NEEDLE', topSpeed: 1.07, accel: 0.88, grip: 1.08, wing: 0.42, cabin: 0.34 },
};

export const FIELD = [
  { name: 'YOU',     driver: 'A. KESTREL', car: 'dart',   paint: '#ffb03a', trim: '#12233d', skill: 1.00 },
  { name: 'VOSS',    driver: 'M. VOSS',    car: 'needle', paint: '#ff4d6d', trim: '#1a0f2e', skill: 0.995 },
  { name: 'IBARRA',  driver: 'L. IBARRA',  car: 'wedge',  paint: '#39f2c0', trim: '#06231f', skill: 0.988 },
  { name: 'OKONKWO', driver: 'T. OKONKWO', car: 'hammer', paint: '#5cc8ff', trim: '#0a1e33', skill: 0.982 },
  { name: 'LINDQVIST', driver: 'S. LINDQVIST', car: 'dart', paint: '#c084fc', trim: '#22103d', skill: 0.976 },
  { name: 'MARLOWE', driver: 'J. MARLOWE', car: 'needle', paint: '#ffd23a', trim: '#33270a', skill: 0.970 },
  { name: 'PETROVA', driver: 'N. PETROVA', car: 'wedge',  paint: '#f2f5f7', trim: '#8a1f2d', skill: 0.964 },
  { name: 'HALE',    driver: 'R. HALE',    car: 'hammer', paint: '#ff7a59', trim: '#33150c', skill: 0.958 },
  { name: 'TANAKA',  driver: 'K. TANAKA',  car: 'dart',   paint: '#7df29a', trim: '#0c2b16', skill: 0.952 },
  { name: 'BRANDT',  driver: 'E. BRANDT',  car: 'needle', paint: '#4d7cff', trim: '#0d1a3d', skill: 0.946 },
  { name: 'OSEI',    driver: 'D. OSEI',    car: 'wedge',  paint: '#ff9d5c', trim: '#33200c', skill: 0.940 },
  { name: 'FROST',   driver: 'I. FROST',   car: 'hammer', paint: '#9be7ff', trim: '#12303e', skill: 0.934 },
];

export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

export function makeRacer(spec, gridSlot) {
  return {
    ...spec, gridSlot,
    z: 0, x: 0, speed: 0, total: 0, lap: 1,
    lapTime: 0, bestLap: Infinity, lastLap: 0, finished: false, finishTime: 0,
    drift: 0, boost: 0, slip: 0, wobble: Math.random() * Math.PI * 2,
    points: 0, gap: 0,
  };
}

export function placeOnGrid(racers, trackLength) {
  // Two columns behind the line, pole on the inside; player starts P8 so
  // the whole field is there to be passed.
  const order = [1, 2, 3, 4, 5, 6, 7, 0, 8, 9, 10, 11];
  order.forEach((racerIndex, slot) => {
    const r = racers[racerIndex];
    r.gridSlot = slot;
    r.total = -(slot + 1) * 900;
    r.z = ((trackLength + r.total) % trackLength + trackLength) % trackLength;
    r.x = slot % 2 === 0 ? -0.42 : 0.42;
    r.speed = 0; r.lap = 1; r.finished = false;
  });
}

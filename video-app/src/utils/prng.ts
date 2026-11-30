export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ParticleSeed {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
  scale: number;
  driftX: number;
  driftZ: number;
}

export function generateParticleSeeds(count: number, seed: number): ParticleSeed[] {
  const rand = mulberry32(seed);
  const out: ParticleSeed[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      x: (rand() - 0.5) * 2,
      y: rand(),
      z: (rand() - 0.5) * 2,
      speed: 0.5 + rand() * 1.1,
      phase: rand() * Math.PI * 2,
      scale: 0.5 + rand() * 1.0,
      driftX: (rand() - 0.5) * 0.6,
      driftZ: (rand() - 0.5) * 0.6,
    });
  }
  return out;
}

// world.js — builds the Helios Reach star system: one star, six original worlds,
// a home dock, and the drifting comet. Everything is seeded so every run charts
// the same system and every screenshot is reproducible.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Each world's hidden wonder: revealed by the first scan, and it changes the
// next move (salvage, free fuel, free scans, a vault, a map reveal).
export const WONDERS = {
  derelict: {
    title: 'DERELICT FREIGHTER FOUND',
    text: 'A silent hauler, holds still sealed. Salvage crew recovers 25 cr of cargo.',
    apply(s) { s.credits += 25; },
  },
  reef: {
    title: 'BIOLUMINESCENT REEF',
    text: 'The shallows sing in blue. Survey data sells for 30 cr at the Dock.',
    apply(s) { s.credits += 30; },
  },
  vents: {
    title: 'MAGMA VENTS',
    text: 'Volcanic gas refines straight into tank fuel. +20 fuel, on the house.',
    apply(s) { s.fuel = Math.min(s.fuelMax, s.fuel + 20); },
  },
  vault: {
    title: 'FROZEN VAULT',
    text: 'An ice-locked cache cracks open: +40 cr — but the cutting torch burns 10 fuel.',
    apply(s) { s.credits += 40; s.fuel = Math.max(0, s.fuel - 10); },
  },
  bloom: {
    title: 'SPORE BLOOM',
    text: 'Glowing spores tune the sensors. Scans cost no fuel for the next 60 seconds.',
    apply(s) { s.freeScanUntil = s.elapsed + 60; },
  },
  station: {
    title: 'ANCIENT RING STATION',
    text: 'A dead station still broadcasts its charts: every world’s richness is revealed.',
    apply(s) { for (const p of s.planets) p.revealed = true; },
  },
};

export function buildWorld() {
  const rand = mulberry32(20261205);
  const star = { name: 'HELIOS PRIME', x: 0, y: 0, r: 150 };

  // Distance from the star sets richness: the farther a world, the richer its ground.
  const defs = [
    { name: 'VESKAR',    x: -560, y: -260, r: 52, color: '#c98a4b', dark: '#7a4a22', kind: 'rocky desert',   richness: 1, wonder: 'derelict', blurb: 'Dust plains and old crash sites.' },
    { name: 'THALASSA',  x: 620,  y: -330, r: 64, color: '#3fa8d8', dark: '#144a6e', kind: 'ocean world',   richness: 2, wonder: 'reef',     blurb: 'One endless sea under thin cloud.' },
    { name: 'EMBERFALL', x: -980, y: 300,  r: 58, color: '#e85d3d', dark: '#6e1f10', kind: 'volcanic world', richness: 3, wonder: 'vents',    blurb: 'Rivers of slow fire.' },
    { name: 'FROSTBITE', x: 1050, y: 380,  r: 56, color: '#bfe6ff', dark: '#5a7fa0', kind: 'ice world',     richness: 3, wonder: 'vault',    blurb: 'Glaciers over a buried sea.' },
    { name: 'VERDANTIA', x: -1420, y: -620, r: 66, color: '#58c96a', dark: '#1f6b2e', kind: 'jungle world',  richness: 4, wonder: 'bloom',    blurb: 'A green so loud it hums.' },
    { name: 'AURELIA',   x: 1520, y: -700, r: 96, color: '#e8c96a', dark: '#8a6a2a', kind: 'ringed giant',  richness: 5, wonder: 'station',  blurb: 'Golden bands over a storm sea.' },
  ];

  const planets = defs.map((d) => ({
    ...d,
    scanned: false,
    landed: false,
    revealed: false,
    oreLeft: d.richness * 4,
    // deterministic surface detail: craters / seas / bands, drawn from the seed
    spots: Array.from({ length: 9 }, () => ({
      a: rand() * Math.PI * 2,
      d: rand() * 0.62,
      r: 0.08 + rand() * 0.16,
    })),
    ringTilt: d.name === 'AURELIA' ? -0.42 : 0,
  }));

  const dock = { name: 'ORBITAL DOCK', x: -180, y: 420, r: 34 };

  // Background stars, three parallax layers.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 130; i++) {
      stars.push({
        x: (rand() - 0.5) * 5200, y: (rand() - 0.5) * 3800,
        r: 0.6 + rand() * 1.6, tw: rand() * Math.PI * 2,
        layer, warm: rand() < 0.25,
      });
    }
  }

  const comet = { x: 900, y: -1100, vx: -26, vy: 18, r: 14, ore: 6 };

  return { star, planets, dock, stars, comet, width: 4200, height: 3200 };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

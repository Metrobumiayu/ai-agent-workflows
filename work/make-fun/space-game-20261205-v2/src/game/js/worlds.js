// worlds.js — builds the Helios Reach star system: one star, six original
// worlds that are mechanically and visually distinct, a home dock, drifting
// asteroids, nebulae, and the comet. Everything is seeded so every run charts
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
  stormeye: {
    title: 'THE EYE OF THE STORM',
    text: 'A calm heart inside the cyclone. Sensors tune themselves: scans are free for 60 s.',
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

  // Distance from the star sets richness: the farther a world, the richer its
  // ground — and the hungrier its hazard. Each world has its own hazard rule.
  const defs = [
    { name: 'VESKAR',    x: -560, y: -260, r: 52, color: '#c98a4b', dark: '#7a4a22', kind: 'dust desert',   richness: 1, wonder: 'derelict',
      hazard: 'Dust haze — scan range halved here', hazardKind: 'dust',
      blurb: 'Dust plains and old crash sites.' },
    { name: 'THALASSA',  x: 620,  y: -330, r: 64, color: '#3fa8d8', dark: '#144a6e', kind: 'ocean world',   richness: 2, wonder: 'reef',
      hazard: 'Tide current — drags the ship sideways', hazardKind: 'current',
      blurb: 'One endless sea under thin cloud.' },
    { name: 'EMBERFALL', x: -980, y: 300,  r: 58, color: '#e85d3d', dark: '#6e1f10', kind: 'lava world',    richness: 3, wonder: 'vents',
      hazard: 'Heat — landing burns 8 fuel in coolant', hazardKind: 'heat',
      blurb: 'Rivers of slow fire.' },
    { name: 'FROSTBITE', x: 1050, y: 380,  r: 56, color: '#bfe6ff', dark: '#5a7fa0', kind: 'ice world',     richness: 3, wonder: 'vault',
      hazard: 'Deep cold — scans cost +2 fuel here', hazardKind: 'cold',
      blurb: 'Glaciers over a buried sea.' },
    { name: 'TEMPESTRA', x: -1420, y: -620, r: 70, color: '#9a7fe8', dark: '#3d2a7a', kind: 'storm world',  richness: 4, wonder: 'stormeye',
      hazard: 'Lightning — strikes drain 3 fuel nearby', hazardKind: 'lightning',
      blurb: 'One cyclone that never ends.' },
    { name: 'AURELIA',   x: 1520, y: -700, r: 96, color: '#e8c96a', dark: '#8a6a2a', kind: 'ringed giant',  richness: 5, wonder: 'station',
      hazard: 'Heavy gravity — pulls the ship in close', hazardKind: 'gravity',
      blurb: 'Golden bands over a storm sea.' },
  ];

  const planets = defs.map((d) => ({
    ...d,
    scanned: false,
    landed: false,
    revealed: false,
    oreLeft: d.richness * 6, // two landings' worth; each landing takes richness*3
    // deterministic surface detail, drawn from the seed
    spots: Array.from({ length: 9 }, () => ({
      a: rand() * Math.PI * 2,
      d: rand() * 0.62,
      r: 0.08 + rand() * 0.16,
    })),
    ringTilt: d.name === 'AURELIA' ? -0.42 : 0,
    spin: rand() * Math.PI * 2,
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

  // Soft nebula clouds: big coloured glows that sit behind everything.
  const nebulae = [
    { x: -1200, y: -900, r: 700, color: '138, 90, 220', a: 0.10 },
    { x: 1100, y: 700, r: 800, color: '40, 120, 200', a: 0.09 },
    { x: 300, y: -1200, r: 600, color: '220, 90, 120', a: 0.07 },
    { x: -1600, y: 600, r: 650, color: '30, 160, 140', a: 0.07 },
  ];

  // An asteroid belt between the inner and outer worlds: visual drift,
  // and a gentle bounce if the ship blunders into one.
  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const d = 900 + rand() * 260;
    asteroids.push({
      x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7,
      r: 7 + rand() * 12, spin: rand() * Math.PI * 2,
      vx: (rand() - 0.5) * 8, vy: (rand() - 0.5) * 8,
    });
  }

  const comet = { x: 900, y: -1100, vx: -26, vy: 18, r: 14, ore: 6 };

  return { star, planets, dock, stars, nebulae, asteroids, comet, width: 4200, height: 3200 };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

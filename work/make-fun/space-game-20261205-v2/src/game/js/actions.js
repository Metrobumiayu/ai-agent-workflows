// actions.js — scanning, landing, mining, docking and lightning: the verbs
// that turn a flight into an expedition. Every discovery is logged and can
// change the next move. Hazards bite here: dust halves scan range, cold adds
// scan cost, heat taxes a landing, lightning strikes near Tempestra.

import { SCAN_COST, ORE_PRICE, GOAL_CREDITS, addLog, showBanner, showToast, showHint, endGame, checkWin, nearestUncharted, scanRange, scanCost } from './state.js';
import { WONDERS, distance } from './worlds.js';

export const LAND_RANGE = 150;
export const DOCK_RANGE = 170;

export function nearestPlanet(state, range) {
  let best = null, bestD = Infinity;
  for (const p of state.planets) {
    const d = distance(state.ship.x, state.ship.y, p.x, p.y) - p.r;
    if (d < range && d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function nearestDock(state) {
  return distance(state.ship.x, state.ship.y, state.dock.x, state.dock.y) - state.dock.r < DOCK_RANGE;
}

export function richnessWord(r) {
  return ['—', 'Poor', 'Fair', 'Rich', 'Very rich', 'Legendary'][r] ?? '—';
}

// The scan range that applies right now: dust haze around Veskar halves it.
export function effectiveScanRange(state) {
  const veskar = state.planets.find((p) => p.name === 'VESKAR');
  const d = distance(state.ship.x, state.ship.y, veskar.x, veskar.y) - veskar.r;
  return d < 420 ? scanRange(state) * 0.5 : scanRange(state);
}

// The scan price right now: deep cold around Frostbite adds 2 fuel.
export function effectiveScanCost(state) {
  const frost = state.planets.find((p) => p.name === 'FROSTBITE');
  const d = distance(state.ship.x, state.ship.y, frost.x, frost.y) - frost.r;
  const extra = d < 420 ? 2 : 0;
  return scanCost(state) + extra;
}

export function tryScan(state) {
  if (state.mode !== 'play' || state.landing || state.dockOpen || !state.started || state.paused) return;
  const free = state.elapsed < state.freeScanUntil;
  const cost = free ? 0 : effectiveScanCost(state);
  if (state.fuel < cost) { showToast(state, 'Not enough fuel to run a scan.'); return; }
  state.fuel -= cost;
  state.scans++;
  state.scanPulse = { x: state.ship.x, y: state.ship.y, t: 0 };
  const planet = nearestPlanet(state, effectiveScanRange(state));
  if (!planet) {
    addLog(state, 'Scan pulse returns only static and starlight. Nothing in range.', 'warn');
    showToast(state, 'Scan: nothing in range. Fly closer to a world.');
    return;
  }
  if (!planet.scanned) {
    planet.scanned = true;
    state.charted++;
    const wonder = WONDERS[planet.wonder];
    addLog(state, `Scanned ${planet.name} — ${planet.kind}, ground: ${richnessWord(planet.richness)}. ${planet.blurb}`, 'good');
    wonder.apply(state);
    addLog(state, `✦ ${planet.name}: ${wonder.text}`, 'good');
    showBanner(state, wonder.title, `${planet.name} · ${planet.kind} · ground ${richnessWord(planet.richness)} · hazard: ${planet.hazard}`);
    if (state.hintStage === 1) {
      state.hintStage = 2;
      showHint(state, '<b>Charted!</b> Now press <b>E</b> near the world to land and mine its ore.');
    }
    checkWin(state);
  } else {
    addLog(state, `Re-scan of ${planet.name}: ground ${richnessWord(planet.richness)}, ${planet.oreLeft}t ore left.`);
    showToast(state, `${planet.name}: ground ${richnessWord(planet.richness)} — ${planet.oreLeft}t ore left.`);
  }
}

export function tryLandOrDock(state) {
  if (state.mode !== 'play' || state.landing || !state.started || state.paused) return;
  if (nearestDock(state)) { openDock(state); return; }
  const planet = nearestPlanet(state, LAND_RANGE);
  if (!planet) {
    showToast(state, 'Nothing to land on here — fly to a world, or the Orbital Dock.');
    return;
  }
  if (planet.oreLeft <= 0) {
    showToast(state, `${planet.name} is mined out. Its ground is spent.`);
    return;
  }
  // Emberfall's heat taxes every landing in coolant.
  if (planet.hazardKind === 'heat') {
    if (state.fuel < 8) { showToast(state, 'Too hot to land — less than 8 fuel for coolant.'); return; }
    state.fuel -= 8;
    addLog(state, 'Emberfall heat: landing burns 8 fuel in coolant.', 'warn');
  }
  state.landing = { planet, t: 0 };
  state.autopilot = null;
  addLog(state, `Touchdown on ${planet.name} — drills out, mining crew away…`);
  showToast(state, `Landing on ${planet.name}…`);
}

export function updateLanding(state, dt) {
  if (!state.landing) return;
  const landing = state.landing;
  landing.t += dt;
  // Ease the ship onto the surface, then lift off with the ore.
  const p = landing.planet;
  const k = Math.min(1, landing.t / 1.2);
  state.ship.x += (p.x - state.ship.x) * k * 0.2;
  state.ship.y += (p.y + p.r * 0.4 - state.ship.y) * k * 0.2;
  state.ship.vx *= 0.9; state.ship.vy *= 0.9;
  if (landing.t >= 2.6) {
    const haul = Math.min(p.richness * 3, p.oreLeft);
    p.oreLeft -= haul;
    p.landed = true;
    state.ore += haul;
    state.mined += haul;
    addLog(state, `Mined ${haul}t of ore on ${p.name}. Hold now ${state.ore}t.`, 'good');
    showBanner(state, `+${haul}t ORE — ${p.name.toUpperCase()}`, `Hold: ${state.ore}t · sell at the Orbital Dock for ${ORE_PRICE} cr/t · ${p.oreLeft}t left here`);
    if (state.hintStage === 2) {
      state.hintStage = 3;
      showHint(state, '<b>Ore aboard!</b> Fly back to the <b>Orbital Dock</b> and press <b>E</b> to sell it and refuel.');
    }
    state.ship.vy = -120;
    state.landing = null;
  }
}

export function openDock(state) {
  state.dockOpen = true;
  state.ship.vx *= 0.2; state.ship.vy *= 0.2;
  addLog(state, 'Docked at the Orbital Dock — trade, refuel, outfit.');
  if (state.hintStage === 3) {
    state.hintStage = 4;
    showHint(state, '<b>Docked!</b> Sell ore, refuel, and buy upgrades — then chase the next world.');
  }
  const next = nearestUncharted(state);
  if (next) addLog(state, `Next uncharted world: ${next.name}, ${Math.round(distance(state.ship.x, state.ship.y, next.x, next.y))} units out.`);
}

export function closeDock(state) {
  state.dockOpen = false;
}

// Tempestra's lightning: telegraphed strikes near the storm world drain fuel.
export function updateLightning(state, dt) {
  if (state.mode !== 'play' || !state.started || state.paused) return;
  if (state.strikeFlash > 0 && !state.freezeFx) state.strikeFlash -= dt;
  const tempestra = state.planets.find((p) => p.name === 'TEMPESTRA');
  const d = distance(state.ship.x, state.ship.y, tempestra.x, tempestra.y) - tempestra.r;
  if (d > 380) { state.strikeTimer = 3.5; return; }
  state.strikeTimer -= dt;
  if (state.strikeTimer <= 0) {
    state.strikeTimer = 3.5 + Math.random() * 1.5;
    state.strikeFlash = 0.35;
    state.fuel = Math.max(0, state.fuel - 3);
    addLog(state, 'Lightning strike near TEMPESTRA — surge drains 3 fuel.', 'warn');
    showToast(state, '⚡ Lightning! −3 fuel. Keep clear of the storm, or be quick.');
  }
}

// Asteroids drift, and a bump knocks the ship off course.
export function updateAsteroids(state, dt) {
  for (const a of state.asteroids) {
    a.x += a.vx * dt; a.y += a.vy * dt;
    a.spin += dt * 0.2;
    const d = Math.hypot(state.ship.x - a.x, state.ship.y - a.y);
    if (d < a.r + 18 && state.mode === 'play' && state.started && !state.paused) {
      const nx = (state.ship.x - a.x) / (d || 1);
      const ny = (state.ship.y - a.y) / (d || 1);
      state.ship.vx += nx * 130;
      state.ship.vy += ny * 130;
      state.ship.x = a.x + nx * (a.r + 20);
      state.ship.y = a.y + ny * (a.r + 20);
      if (!state._bumped) {
        state._bumped = true;
        addLog(state, 'Clipped an asteroid in the belt — hull holds, course knocked wide.', 'warn');
        showToast(state, 'Asteroid bump! Watch the belt.');
      }
    }
  }
}

export { SCAN_COST, ORE_PRICE, GOAL_CREDITS };

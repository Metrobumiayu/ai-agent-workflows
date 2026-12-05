// scan.js — scanning, landing, mining, docking and selling: the verbs that
// turn a flight into an expedition. Every discovery is logged and can change
// the next move.

import { SCAN_COST, ORE_PRICE, REFUEL_RATE, GOAL_CREDITS, addLog, showBanner, showToast, endGame, nearestUncharted } from './state.js';
import { WONDERS, distance } from './world.js';

export const SCAN_RANGE = 420;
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

export function tryScan(state) {
  if (state.mode !== 'play' || state.landing) return;
  const free = state.elapsed < state.freeScanUntil;
  if (!free && state.fuel < SCAN_COST) { showToast(state, 'Not enough fuel to run a scan.'); return; }
  if (!free) state.fuel -= SCAN_COST;
  state.scans++;
  state.scanPulse = { x: state.ship.x, y: state.ship.y, t: 0 };
  const planet = nearestPlanet(state, SCAN_RANGE);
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
    showBanner(state, wonder.title, `${planet.name} · ${planet.kind} · ground ${richnessWord(planet.richness)}`);
    if (state.credits >= GOAL_CREDITS) {
      endGame(state, 'won', `Charter complete — ${state.credits} cr banked with ${state.charted} worlds charted.`);
    }
  } else {
    addLog(state, `Re-scan of ${planet.name}: ground ${richnessWord(planet.richness)}, ${planet.oreLeft}t ore left.`);
    showToast(state, `${planet.name}: ground ${richnessWord(planet.richness)} — ${planet.oreLeft}t ore left.`);
  }
}

export function tryLandOrDock(state) {
  if (state.mode !== 'play' || state.landing) return;
  if (nearestDock(state)) { dockAndTrade(state); return; }
  const planet = nearestPlanet(state, LAND_RANGE);
  if (!planet) {
    showToast(state, 'Nothing to land on here — fly to a world, or the Orbital Dock.');
    return;
  }
  if (planet.oreLeft <= 0) {
    showToast(state, `${planet.name} is mined out. Its ground is spent.`);
    return;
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
    const haul = Math.min(planetHaul(p), p.oreLeft);
    p.oreLeft -= haul;
    p.landed = true;
    state.ore += haul;
    state.mined += haul;
    addLog(state, `Mined ${haul}t of ore on ${p.name}. Hold now ${state.ore}t.`, 'good');
    showBanner(state, `+${haul}t ORE — ${p.name.toUpperCase()}`, `Hold: ${state.ore}t · sell at the Orbital Dock for ${ORE_PRICE} cr/t`);
    state.ship.vy = -120;
    state.landing = null;
  }
}

function planetHaul(p) {
  return p.richness * 4;
}

export function dockAndTrade(state) {
  const ship = state.ship;
  ship.vx *= 0.2; ship.vy *= 0.2;
  let lines = [];
  if (state.ore > 0) {
    const earned = state.ore * ORE_PRICE;
    state.credits += earned;
    lines.push(`sold ${state.ore}t ore for ${earned} cr`);
    addLog(state, `Docked — sold ${state.ore}t ore for ${earned} cr. Balance ${state.credits} cr.`, 'good');
    state.ore = 0;
  }
  const missing = state.fuelMax - state.fuel;
  if (missing > 0.5) {
    const chunks = Math.floor(missing / 25);
    const affordable = Math.min(chunks, Math.floor(state.credits / REFUEL_RATE));
    if (affordable > 0) {
      const fuelBought = affordable * 25;
      const cost = affordable * REFUEL_RATE;
      state.fuel = Math.min(state.fuelMax, state.fuel + fuelBought);
      state.credits -= cost;
      lines.push(`bought ${fuelBought} fuel for ${cost} cr`);
      addLog(state, `Refuelled ${fuelBought} fuel for ${cost} cr. Tank ${Math.round(state.fuel)}.`);
    } else {
      lines.push('no credits to refuel — the tank stays as it is');
      addLog(state, 'Dock offers fuel at 10 cr per 25 — not enough credits to buy any.', 'warn');
    }
  }
  if (lines.length === 0) {
    showToast(state, 'Docked. Hold empty, tank full — nothing to trade.');
  } else {
    showBanner(state, 'ORBITAL DOCK', lines.join(' · '));
  }
  if (state.credits >= GOAL_CREDITS) {
    endGame(state, 'won', `Charter complete — ${state.credits} cr banked with ${state.charted} worlds charted.`);
  }
  const next = nearestUncharted(state);
  if (next) addLog(state, `Next uncharted world: ${next.name}, ${Math.round(distance(state.ship.x, state.ship.y, next.x, next.y))} units out.`);
}

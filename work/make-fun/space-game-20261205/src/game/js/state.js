// state.js — the single game state object and the rules that change it:
// fuel burn, the mission clock, ore, credits, charting, win and loss.

export const GOAL_CREDITS = 150;
export const MISSION_SECONDS = 12 * 60;
export const FUEL_MAX = 100;
export const SCAN_COST = 4;
export const ORE_PRICE = 6;
export const REFUEL_RATE = 10; // credits per 25 fuel

export function newGameState(world) {
  return {
    mode: 'play', // play | won | lost
    elapsed: 0,
    timeLeft: MISSION_SECONDS,
    fuel: FUEL_MAX,
    fuelMax: FUEL_MAX,
    ore: 0,
    credits: 0,
    charted: 0,
    mined: 0,
    scans: 0,
    freeScanUntil: 0,
    log: [],
    banner: null,
    bannerUntil: 0,
    toast: null,
    toastUntil: 0,
    endReason: '',
    ship: {
      x: world.dock.x + 90, y: world.dock.y - 40,
      vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false,
    },
    autopilot: null, // {x, y, label}
    scanPulse: null, // {x, y, t}
    landing: null, // {planet, t} while the landing sequence runs
    camera: { x: 0, y: 0, zoom: 0.62, mapView: false, mapZoom: 0.30, mapCX: 0, mapCY: 0 },
    planets: world.planets,
    stars: world.stars,
    dock: world.dock,
    star: world.star,
    comet: world.comet,
  };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function addLog(state, text, kind = '') {
  state.log.unshift({ t: state.elapsed, text, kind });
  if (state.log.length > 40) state.log.pop();
}

export function showBanner(state, title, sub, seconds = 4) {
  state.banner = { title, sub };
  state.bannerUntil = state.elapsed + seconds;
}

export function showToast(state, text, seconds = 3) {
  state.toast = text;
  state.toastUntil = state.elapsed + seconds;
}

// Called every frame: clock, stranded check, win/lose.
export function tickClock(state, dt) {
  if (state.mode !== 'play') return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    if (state.credits >= GOAL_CREDITS) endGame(state, 'won', 'Charter complete — the clock ran out with the hold full.');
    else endGame(state, 'lost', `The mission clock ran out at ${state.credits} cr — the charter needed ${GOAL_CREDITS} cr.`);
  }
  // Stranded: no fuel, barely drifting, far from the Dock.
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  const dockDist = Math.hypot(state.ship.x - state.dock.x, state.ship.y - state.dock.y);
  if (state.fuel <= 0 && speed < 6 && dockDist > 220) {
    endGame(state, 'lost', 'Out of fuel and adrift too far from the Dock — the rescue tug tows the Prospector home.');
  }
}

export function endGame(state, mode, reason) {
  state.mode = mode;
  state.endReason = reason;
  state.autopilot = null;
  state.landing = null;
}

export function nearestUncharted(state) {
  let best = null, bestD = Infinity;
  for (const p of state.planets) {
    if (p.scanned) continue;
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

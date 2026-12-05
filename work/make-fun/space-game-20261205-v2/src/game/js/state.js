// state.js — the single game state object and the rules that change it:
// fuel burn, the 12-minute mission clock, ore, credits, charter progress,
// charting, upgrades, win and loss.

export const GOAL_CREDITS = 150;
export const MISSION_SECONDS = 12 * 60;
export const BASE_FUEL_MAX = 100;
export const SCAN_COST = 4;
export const ORE_PRICE = 6;
export const REFUEL_CHUNK = 25; // fuel per purchase
export const REFUEL_PRICE = 10; // credits per chunk

export const UPGRADES = {
  tank: { name: 'TANK Mk II', price: 40, blurb: '+50 max fuel — fly farther per fill' },
  scanner: { name: 'SCANNER Mk II', price: 35, blurb: 'Scan range +60%, scans cost 2 fuel' },
  engine: { name: 'ION ENGINE', price: 45, blurb: 'Thrust +35%, top speed +25%' },
};

export function newGameState(world) {
  return {
    mode: 'play', // play | won | lost
    started: false, // intro card still up
    paused: false,
    elapsed: 0,
    timeLeft: MISSION_SECONDS,
    fuel: BASE_FUEL_MAX,
    fuelMax: BASE_FUEL_MAX,
    ore: 0,
    credits: 0,
    charted: 0,
    mined: 0,
    scans: 0,
    freeScanUntil: 0,
    upgrades: { tank: false, scanner: false, engine: false },
    log: [],
    banner: null,
    bannerUntil: 0,
    toast: null,
    toastUntil: 0,
    hint: '',
    hintUntil: 0,
    hintStage: 0, // onboarding step: 0 thrust, 1 scan, 2 land, 3 dock
    endReason: '',
    ship: {
      x: world.dock.x + 90, y: world.dock.y - 40,
      vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false,
    },
    autopilot: null, // {x, y, label, arrive}
    scanPulse: null, // {x, y, t}
    strikeFlash: 0, // lightning flash timer near TEMPESTRA
    strikeTimer: 3.5,
    landing: null, // {planet, t} while the landing sequence runs
    dockOpen: false,
    camera: { x: 0, y: 0, zoom: 0.62, mapView: false, mapZoom: 0.30, mapCX: 0, mapCY: 0 },
    planets: world.planets,
    stars: world.stars,
    nebulae: world.nebulae,
    asteroids: world.asteroids,
    dock: world.dock,
    star: world.star,
    comet: world.comet,
    particles: [],
  };
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function charterPct(state) {
  return Math.min(100, Math.round((state.credits / GOAL_CREDITS) * 100));
}

export function scanRange(state) {
  return state.upgrades.scanner ? 670 : 420;
}

export function scanCost(state) {
  return state.upgrades.scanner ? 2 : SCAN_COST;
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

export function showHint(state, text, seconds = 9) {
  state.hint = text;
  state.hintUntil = state.elapsed + seconds;
}

// Called every frame: clock, stranded check, win/lose.
export function tickClock(state, dt) {
  if (state.mode !== 'play' || !state.started || state.paused) return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    if (state.credits >= GOAL_CREDITS) endGame(state, 'won', 'Charter complete — the clock ran out with the hold full.');
    else endGame(state, 'lost', `The mission clock ran out at ${state.credits} cr — the charter needed ${GOAL_CREDITS} cr.`);
    return;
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
  state.dockOpen = false;
}

export function checkWin(state) {
  if (state.mode === 'play' && state.credits >= GOAL_CREDITS) {
    endGame(state, 'won', `Charter complete — ${state.credits} cr banked with ${state.charted} worlds charted.`);
    return true;
  }
  return false;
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

// The hazard the ship is closest to right now, for the objective panel.
export function nearestHazard(state) {
  let best = null, bestD = Infinity;
  for (const p of state.planets) {
    if (!p.hazard) continue;
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y) - p.r;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? { planet: best, dist: Math.round(bestD) } : null;
}

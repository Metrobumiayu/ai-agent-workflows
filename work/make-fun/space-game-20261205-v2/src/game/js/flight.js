// flight.js — the Prospector's flight model: thrust with visible drift,
// gentle damping, engine exhaust particles, a click-to-fly autopilot, and the
// hazards that push the ship around (Aurelia's gravity, Thalassa's current).

export const BASE_THRUST = 260;   // px/s^2
export const BASE_BURN = 6;       // fuel per second of thrust
export const DAMPING = 0.35;      // per second of velocity retained loss
export const BASE_MAX_SPEED = 420;

export function thrustPower(state) {
  return state.upgrades.engine ? BASE_THRUST * 1.35 : BASE_THRUST;
}

export function maxSpeed(state) {
  return state.upgrades.engine ? BASE_MAX_SPEED * 1.25 : BASE_MAX_SPEED;
}

export function updateShip(state, input, dt) {
  const ship = state.ship;
  if (state.mode !== 'play' || state.landing || state.dockOpen || !state.started || state.paused) {
    ship.thrusting = false;
    return;
  }

  let ax = 0, ay = 0;
  ship.thrusting = false;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;

  // Autopilot: "arrive" steering — desired speed shrinks to zero at the
  // arrival circle, so the ship brakes instead of blowing a thousand units
  // past the world it was sent to.
  if (state.autopilot && ax === 0 && ay === 0) {
    const dx = state.autopilot.x - ship.x;
    const dy = state.autopilot.y - ship.y;
    const d = Math.hypot(dx, dy);
    const arrive = state.autopilot.arrive ?? 130;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (d < arrive && speed < 80) {
      state.autopilot = null;
    } else if (state.fuel > 0) {
      const want = Math.min(maxSpeed(state) * 0.9, Math.max(0, (d - arrive) * 1.5));
      const dvx = (dx / (d || 1)) * want - ship.vx;
      const dvy = (dy / (d || 1)) * want - ship.vy;
      const dm = Math.hypot(dvx, dvy);
      if (dm > 1) {
        const step = Math.min(dm, thrustPower(state) * dt);
        const kx = (dvx / dm) * step;
        const ky = (dvy / dm) * step;
        ship.vx += kx;
        ship.vy += ky;
        state.fuel = Math.max(0, state.fuel - BASE_BURN * dt);
        ship.thrusting = true;
        ship.angle = Math.atan2(dvy, dvx);
        spawnExhaust(state, ship, dvx / dm, dvy / dm);
      }
    }
  }

  const mag = Math.hypot(ax, ay);
  if (mag > 0.01 && state.fuel > 0) {
    ax /= mag; ay /= mag;
    ship.vx += ax * thrustPower(state) * dt;
    ship.vy += ay * thrustPower(state) * dt;
    state.fuel = Math.max(0, state.fuel - BASE_BURN * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(ay, ax);
    spawnExhaust(state, ship, ax, ay);
  }

  applyHazards(state, dt);

  // Drift: velocity decays slowly, so the ship glides and overshoots.
  const damp = Math.exp(-DAMPING * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  const cap = maxSpeed(state);
  if (speed > cap) { ship.vx *= cap / speed; ship.vy *= cap / speed; }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system edge pushes back gently instead of a hard wall.
  const m = 200;
  if (ship.x < -2100 + m) ship.vx += 60 * dt;
  if (ship.x > 2100 - m) ship.vx -= 60 * dt;
  if (ship.y < -1600 + m) ship.vy += 60 * dt;
  if (ship.y > 1600 - m) ship.vy -= 60 * dt;
}

// Aurelia's gravity pulls the ship in close; Thalassa's tide drags it sideways.
export function applyHazards(state, dt) {
  const ship = state.ship;
  for (const p of state.planets) {
    const dx = p.x - ship.x;
    const dy = p.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (p.hazardKind === 'gravity' && d < 520 && d > p.r) {
      const pull = 90 * (1 - d / 520);
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }
    if (p.hazardKind === 'current' && d < p.r + 320) {
      const push = 34 * (1 - Math.max(0, d - p.r) / 320);
      ship.vx += (-dy / (d || 1)) * push * dt;
      ship.vy += (dx / (d || 1)) * push * dt;
    }
  }
}

export function spawnExhaust(state, ship, ax, ay) {
  const backX = ship.x - Math.cos(ship.angle) * 16;
  const backY = ship.y - Math.sin(ship.angle) * 16;
  for (let i = 0; i < 2; i++) {
    state.particles.push({
      x: backX + (Math.random() - 0.5) * 6,
      y: backY + (Math.random() - 0.5) * 6,
      vx: -ax * 120 + (Math.random() - 0.5) * 40,
      vy: -ay * 120 + (Math.random() - 0.5) * 40,
      life: 0.5 + Math.random() * 0.3,
      max: 0.8,
      size: 2 + Math.random() * 3,
      hot: Math.random() < 0.6,
    });
  }
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.96; p.vy *= 0.96;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.particles.length > 400) state.particles.splice(0, state.particles.length - 400);
}

// Camera follows the ship; M (or the MAP button) pulls out to the whole system.
export function updateCamera(state, canvas, dt) {
  const cam = state.camera;
  const targetZoom = cam.holdZoom ?? (cam.mapView ? cam.mapZoom : 0.62);
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 3);
  const viewW = canvas.width / cam.zoom;
  const viewH = canvas.height / cam.zoom;
  let tx = state.ship.x - viewW / 2;
  let ty = state.ship.y - viewH / 2;
  if (cam.mapView) { tx = cam.mapCX - viewW / 2; ty = cam.mapCY - viewH / 2; }
  cam.x += (tx - cam.x) * Math.min(1, dt * 4);
  cam.y += (ty - cam.y) * Math.min(1, dt * 4);
}

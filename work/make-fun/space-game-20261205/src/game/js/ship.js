// ship.js — the Prospector's flight model: thrust with visible drift, gentle
// damping, engine exhaust particles, and a click-to-fly autopilot.

export const THRUST = 260;      // px/s^2
export const BURN_RATE = 6;     // fuel per second of thrust
export const DAMPING = 0.35;    // per second of velocity retained loss
export const MAX_SPEED = 420;

export function createParticles() {
  return [];
}

export function updateShip(state, input, dt) {
  const ship = state.ship;
  if (state.mode !== 'play' || state.landing) { ship.thrusting = false; return; }

  let ax = 0, ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;

  // Autopilot: steer toward the clicked world, ease off as we arrive.
  if (state.autopilot && ax === 0 && ay === 0) {
    const dx = state.autopilot.x - ship.x;
    const dy = state.autopilot.y - ship.y;
    const d = Math.hypot(dx, dy);
    const arrive = state.autopilot.arrive ?? 130;
    if (d < arrive) {
      state.autopilot = null;
    } else {
      const k = Math.min(1, d / 300);
      ax = (dx / d) * k;
      ay = (dy / d) * k;
    }
  }

  const mag = Math.hypot(ax, ay);
  ship.thrusting = false;
  if (mag > 0.01 && state.fuel > 0) {
    ax /= mag; ay /= mag;
    ship.vx += ax * THRUST * dt;
    ship.vy += ay * THRUST * dt;
    state.fuel = Math.max(0, state.fuel - BURN_RATE * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(ay, ax);
    spawnExhaust(state, ship, ax, ay);
  }

  // Drift: velocity decays slowly, so the ship glides and overshoots.
  const damp = Math.exp(-DAMPING * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) { ship.vx *= MAX_SPEED / speed; ship.vy *= MAX_SPEED / speed; }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system edge pushes back gently instead of a hard wall.
  const m = 200;
  if (ship.x < -2100 + m) ship.vx += 60 * dt;
  if (ship.x > 2100 - m) ship.vx -= 60 * dt;
  if (ship.y < -1600 + m) ship.vy += 60 * dt;
  if (ship.y > 1600 - m) ship.vy -= 60 * dt;
}

export function spawnExhaust(state, ship, ax, ay) {
  if (!state.particles) state.particles = [];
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
  if (!state.particles) return;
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
  const targetZoom = cam.mapView ? cam.mapZoom : 0.62;
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 3);
  const viewW = canvas.width / cam.zoom;
  const viewH = canvas.height / cam.zoom;
  let tx = state.ship.x - viewW / 2;
  let ty = state.ship.y - viewH / 2;
  if (cam.mapView) { tx = cam.mapCX - viewW / 2; ty = cam.mapCY - viewH / 2; }
  cam.x += (tx - cam.x) * Math.min(1, dt * 4);
  cam.y += (ty - cam.y) * Math.min(1, dt * 4);
}

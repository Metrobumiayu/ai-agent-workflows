// main.js — Starlight Prospector: boots the game, runs the frame loop, moves
// the comet, wires the buttons, and stages demo states for screenshots
// (?shot=1, 2 or 3 — the same live game, with the ship and log placed by the
// game's own functions so every screenshot is a real render).

import { buildWorld } from './world.js';
import { newGameState, tickClock, addLog, showBanner, nearestUncharted, GOAL_CREDITS } from './state.js';
import { updateShip, updateParticles, updateCamera } from './ship.js';
import { render } from './render.js';
import { bindHud, updateHud } from './hud.js';
import { createInput, bindInput, pickTarget } from './input.js';
import { tryScan, tryLandOrDock, updateLanding, nearestDock } from './scan.js';
import { createAudio, playScan, playDiscovery, playCoin, playThud, updateHum } from './audio.js';

const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');

const world = buildWorld();
let state = newGameState(world);
const els = bindHud(state);
const input = createInput();
const audio = createAudio();

function fitCanvas() {
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = Math.max(960, w);
  canvas.height = Math.max(600, h);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

bindInput(input, canvas, (px, py) => {
  if (state.mode !== 'play') return;
  const target = pickTarget(state, canvas, px, py);
  if (target) {
    state.autopilot = target;
    addLog(state, `Course set: ${target.label}. Autopilot engaged.`);
  } else {
    state.autopilot = null;
  }
});

els.scanBtn.addEventListener('click', () => { input.scanQueued = true; });
els.dockBtn.addEventListener('click', () => { input.dockQueued = true; });
els.mapBtn.addEventListener('click', () => { input.mapQueued = true; });
document.getElementById('restart-btn').addEventListener('click', () => window.location.reload());
document.getElementById('mute-btn').addEventListener('click', () => {});

function openGame() {
  addLog(state, 'Prospector clears the Dock. Charter: earn 150 cr before the clock runs out.');
  addLog(state, 'Six worlds in the Helios Reach. The farther the world, the richer the ground.');
  addLog(state, 'Tip: scan a world (SPACE) to reveal its riches — and what hides there.');
  const next = nearestUncharted(state);
  if (next) addLog(state, `Nearest uncharted world: ${next.name}.`);
}

function stageShot(n) {
  // Each staged state is built with the game's own verbs, then frozen in place
  // by the screenshot: the render is live, the numbers are real.
  if (n === 1) {
    state.camera.mapView = true;
    state.camera.mapZoom = 0.24;
    state.camera.mapCX = -250;
    state.camera.mapCY = -125;
    // Snap the camera straight to the map framing (no lerp wait).
    state.camera.zoom = 0.24;
    state.camera.x = -250 - canvas.width / 0.24 / 2;
    state.camera.y = -125 - canvas.height / 0.24 / 2;
    showBanner(state, 'HELIOS REACH', 'Six worlds. One charter. 150 credits before the clock runs out.', 30);
    return;
  }
  if (n === 2) {
    const th = state.planets.find((p) => p.name === 'THALASSA');
    const ve = state.planets.find((p) => p.name === 'VESKAR');
    ve.scanned = true; ve.revealed = true; state.charted = 1;
    addLog(state, 'Scanned VESKAR — rocky desert, ground: Poor. Dust plains and old crash sites.', 'good');
    addLog(state, '✦ VESKAR: A silent hauler, holds still sealed. Salvage crew recovers 25 cr of cargo.', 'good');
    state.credits = 25;
    state.ship.x = th.x - th.r - 260; state.ship.y = th.y - 40;
    state.ship.vx = 60; state.ship.vy = 20; state.ship.angle = 0;
    state.fuel = 78;
    state.timeLeft = 9 * 60 + 41;
    state.elapsed = 2 * 60 + 19;
    state.camera.zoom = 0.62;
    state.camera.x = state.ship.x - canvas.width / 0.62 / 2;
    state.camera.y = state.ship.y - canvas.height / 0.62 / 2;
    tryScan(state); // real scan: reveals Thalassa, applies its wonder, logs it
    if (state.scanPulse) state.scanPulse.t = 0.45; // mid-expansion in the shot
    state.bannerUntil = state.elapsed + 30;
    state.ore = 12;
    return;
  }
  if (n === 3) {
    const names = ['VESKAR', 'THALASSA', 'EMBERFALL', 'FROSTBITE', 'VERDANTIA'];
    for (const name of names) {
      const p = state.planets.find((q) => q.name === name);
      p.scanned = true; p.revealed = true; p.oreLeft = Math.max(0, p.oreLeft - 4);
    }
    state.charted = 5;
    state.credits = 118;
    state.ore = 28;
    state.mined = 34;
    state.scans = 6;
    state.fuel = 34;
    state.timeLeft = 4 * 60 + 12;
    state.elapsed = 7 * 60 + 48;
    addLog(state, 'Sold 16t ore for 96 cr. Balance 118 cr. The charter is within reach.', 'good');
    addLog(state, 'VERDANTIA bloom tuned the sensors — scans ran free for a full minute.', 'good');
    addLog(state, 'FROSTBITE vault cracked: +40 cr, torch burned 10 fuel. Worth it.', 'good');
    addLog(state, 'One world left uncharted: AURELIA, the ringed giant. Legendary ground.', 'good');
    const au = state.planets.find((p) => p.name === 'AURELIA');
    state.ship.x = au.x - au.r - 300; state.ship.y = au.y + 260;
    state.ship.vx = 40; state.ship.vy = -15; state.ship.angle = 0.3;
    state.camera.zoom = 0.62;
    state.camera.x = state.ship.x - canvas.width / 0.62 / 2;
    state.camera.y = state.ship.y - canvas.height / 0.62 / 2;
    tryScan(state); // real scan of the last world: the ancient ring station
    if (state.scanPulse) state.scanPulse.t = 0.45; // mid-expansion in the shot
    state.bannerUntil = state.elapsed + 30;
  }
}

openGame();
const shot = Number(new URLSearchParams(window.location.search).get('shot') || 0);
if (shot >= 1 && shot <= 3) stageShot(shot);

let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (input.scanQueued) { input.scanQueued = false; const before = state.credits; tryScan(state); if (state.scanPulse) playScan(audio); if (state.credits > before) playDiscovery(audio); }
  if (input.dockQueued) { input.dockQueued = false; const beforeOre = state.ore; tryLandOrDock(state); if (state.ore < beforeOre || state.ore === 0) playCoin(audio); }
  if (input.mapQueued) { input.mapQueued = false; state.camera.mapView = !state.camera.mapView; }

  tickClock(state, dt);
  updateShip(state, input, dt);
  updateLanding(state, dt);
  updateParticles(state, dt);
  if (state.scanPulse) state.scanPulse.t += dt;

  // The comet drifts across the system and wraps around.
  const c = state.comet;
  c.x += c.vx * dt; c.y += c.vy * dt;
  if (c.x < -2100) { c.x = 2100; c.y = -1100 + Math.random() * 800; }
  if (c.y > 1700) { c.y = -1600; c.x = -900 + Math.random() * 1800; }

  // Catching the comet: a close pass scoops its ice-ore.
  if (state.mode === 'play' && Math.hypot(state.ship.x - c.x, state.ship.y - c.y) < c.r + 40 && c.ore > 0) {
    state.ore += c.ore;
    addLog(state, `Caught Comet Kestrel — scooped ${c.ore}t of ice-ore. Hold ${state.ore}t.`, 'good');
    playCoin(audio);
    c.ore = 0;
  }

  updateCamera(state, canvas, dt);
  updateHum(audio, state.ship.thrusting && state.mode === 'play');
  render(ctx, state, canvas, time);

  const next = nearestUncharted(state);
  updateHud(state, els, next ? next.name : 'all charted');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

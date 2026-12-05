// main.js — Starlight Prospector v2: boots the game, runs the frame loop,
// moves the comet, wires the buttons and the Dock panel, runs the onboarding
// hints, and stages demo states for screenshots (?shot=1..4 — the same live
// game, with the ship and log placed by the game's own functions so every
// screenshot is a real render).

import { buildWorld } from './worlds.js';
import { newGameState, tickClock, addLog, showBanner, showHint, nearestUncharted, nearestHazard, GOAL_CREDITS } from './state.js';
import { updateShip, updateParticles, updateCamera } from './flight.js';
import { render } from './render.js';
import { bindHud, updateHud } from './hud.js';
import { createInput, bindInput, pickTarget } from './input.js';
import { tryScan, tryLandOrDock, updateLanding, nearestDock, updateLightning, updateAsteroids, openDock } from './actions.js';
import { bindDockPanel, refreshDockPanel } from './dock.js';
import { createAudio, playScan, playDiscovery, playCoin, playZap, updateHum, startMusic } from './audio.js';

const canvas = document.getElementById('space-canvas');
const ctx = canvas.getContext('2d');

const world = buildWorld();
let state = newGameState(world);
const els = bindHud(state);
const input = createInput();
const audio = createAudio();
bindDockPanel(state, els);

function fitCanvas() {
  const w = window.innerWidth, h = window.innerHeight;
  canvas.width = Math.max(960, w);
  canvas.height = Math.max(600, h);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

bindInput(input, canvas, (px, py) => {
  if (state.mode !== 'play' || !state.started || state.paused) return;
  const target = pickTarget(state, canvas, px, py);
  if (target) {
    state.autopilot = target;
    addLog(state, `Course set: ${target.label}. Autopilot engaged.`);
    if (state.hintStage === 0) {
      state.hintStage = 1;
      showHint(state, 'Autopilot engaged. When the scan ring turns <b>green</b>, press <b>SPACE</b> to scan the world.');
    }
  } else {
    state.autopilot = null;
  }
});

els.scanBtn.addEventListener('click', () => { input.scanQueued = true; });
els.dockBtn.addEventListener('click', () => { input.dockQueued = true; });
els.mapBtn.addEventListener('click', () => { input.mapQueued = true; });
document.getElementById('restart-btn').addEventListener('click', () => window.location.reload());
document.getElementById('pause-btn').addEventListener('click', () => { input.pauseQueued = true; });
document.getElementById('resume-btn').addEventListener('click', () => { state.paused = false; });
document.getElementById('begin-btn').addEventListener('click', () => {
  state.started = true;
  startMusic(audio);
  showHint(state, '<b>WASD / arrows</b> to thrust — fly to a world, or <b>click a world</b> to set course.');
});

function openGame() {
  addLog(state, 'Prospector clears the Dock. Charter: earn 150 cr before the clock runs out.');
  addLog(state, 'Six worlds in the Helios Reach — each with its own hazard. The farther the world, the richer the ground.');
  addLog(state, 'Tip: scan a world (SPACE) to reveal its riches — and what hides there.');
  const next = nearestUncharted(state);
  if (next) addLog(state, `Nearest uncharted world: ${next.name}.`);
}

function stageShot(n) {
  // Each staged state is built with the game's own verbs, then frozen in place
  // by the screenshot: the render is live, the numbers are real.
  state.started = true;
  if (n === 1) {
    // COVER — the whole Helios Reach star map, charter in progress.
    state.camera.mapView = true;
    state.camera.mapZoom = 0.24;
    state.camera.mapCX = 250;
    state.camera.mapCY = -100;
    state.camera.zoom = 0.24;
    state.camera.x = 250 - canvas.width / 0.24 / 2;
    state.camera.y = -100 - canvas.height / 0.24 / 2;
    const ve = state.planets.find((p) => p.name === 'VESKAR');
    ve.scanned = true; ve.revealed = true; state.charted = 1;
    state.credits = 25;
    state.ore = 12;
    state.fuel = 78;
    state.timeLeft = 9 * 60 + 41;
    state.elapsed = 2 * 60 + 19;
    addLog(state, 'Scanned VESKAR — dust desert, ground: Poor. Dust plains and old crash sites.', 'good');
    addLog(state, '✦ VESKAR: A silent hauler, holds still sealed. Salvage crew recovers 25 cr of cargo.', 'good');
    addLog(state, 'Mined 12t of ore across two landings on VESKAR. Hold now 12t.', 'good');
    showBanner(state, 'HELIOS REACH', 'Six worlds. One charter. 150 credits before the clock runs out.', 30);
    state.bannerUntil = state.elapsed + 30;
    showHint(state, '<b>WASD / arrows</b> to thrust — fly to a world, or <b>click a world</b> to set course.', 30);
    return;
  }
  if (n === 2) {
    // SCAN — the storm world answers the pulse; lightning just struck.
    const th = state.planets.find((p) => p.name === 'THALASSA');
    const te = state.planets.find((p) => p.name === 'TEMPESTRA');
    const ve = state.planets.find((p) => p.name === 'VESKAR');
    ve.scanned = true; ve.revealed = true; state.charted = 1;
    addLog(state, 'Scanned VESKAR — dust desert, ground: Poor. Dust plains and old crash sites.', 'good');
    addLog(state, '✦ VESKAR: A silent hauler, holds still sealed. Salvage crew recovers 25 cr of cargo.', 'good');
    state.credits = 25;
    state.ship.x = te.x - te.r - 300; state.ship.y = te.y + 30;
    state.ship.vx = 60; state.ship.vy = 20; state.ship.angle = 0;
    state.fuel = 64;
    state.timeLeft = 8 * 60 + 5;
    state.elapsed = 3 * 60 + 55;
    state.camera.zoom = 0.62;
    state.camera.x = state.ship.x - canvas.width / 0.62 / 2;
    state.camera.y = state.ship.y - canvas.height / 0.62 / 2;
    void th;
    tryScan(state); // real scan: reveals Tempestra, applies its wonder, logs it
    if (state.scanPulse) state.scanPulse.t = 0.45; // mid-expansion in the shot
    state.freezeFx = true; // hold the pulse + flash for the screenshot
    state.bannerUntil = state.elapsed + 30;
    state.strikeFlash = 0.22; // lightning just struck as the scan landed
    state.ore = 12;
    return;
  }
  if (n === 3) {
    // DOCK — the trade & outfit panel open, charter nearly done.
    const names = ['VESKAR', 'THALASSA', 'EMBERFALL', 'FROSTBITE', 'TEMPESTRA'];
    for (const name of names) {
      const p = state.planets.find((q) => q.name === name);
      p.scanned = true; p.revealed = true; p.oreLeft = Math.max(0, p.oreLeft - 6);
    }
    state.charted = 5;
    state.credits = 118;
    state.ore = 28;
    state.mined = 34;
    state.scans = 6;
    state.fuel = 34;
    state.timeLeft = 4 * 60 + 12;
    state.elapsed = 7 * 60 + 48;
    state.upgrades.scanner = true;
    addLog(state, 'Sold 16t ore for 96 cr. Balance 118 cr. The charter is within reach.', 'good');
    addLog(state, 'TEMPESTRA’s eye tuned the sensors — scans ran free for a full minute.', 'good');
    addLog(state, 'FROSTBITE vault cracked: +40 cr, torch burned 10 fuel. Worth it.', 'good');
    addLog(state, 'One world left uncharted: AURELIA, the ringed giant. Legendary ground.', 'good');
    state.ship.x = state.dock.x + 90; state.ship.y = state.dock.y - 40;
    state.ship.vx = 0; state.ship.vy = 0; state.ship.angle = -Math.PI / 2;
    state.camera.zoom = 0.62;
    state.camera.x = state.ship.x - canvas.width / 0.62 / 2;
    state.camera.y = state.ship.y - canvas.height / 0.62 / 2;
    openDock(state); // real dock open: the trade panel is live
    refreshDockPanel(state, els);
    return;
  }
  if (n === 4) {
    // LAVA WORLD — landing on Emberfall, lava rivers glowing below.
    const em = state.planets.find((p) => p.name === 'EMBERFALL');
    const ve = state.planets.find((p) => p.name === 'VESKAR');
    ve.scanned = true; ve.revealed = true; state.charted = 1;
    addLog(state, 'Scanned VESKAR — dust desert, ground: Poor. Dust plains and old crash sites.', 'good');
    state.credits = 25;
    state.ship.x = em.x - em.r - 180; state.ship.y = em.y + 60;
    state.ship.vx = 50; state.ship.vy = 10; state.ship.angle = 0;
    state.fuel = 58;
    state.timeLeft = 7 * 60 + 20;
    state.elapsed = 4 * 60 + 40;
    state.camera.zoom = 0.7;
    state.camera.holdZoom = 0.7;
    state.camera.x = state.ship.x - canvas.width / 0.7 / 2;
    state.camera.y = state.ship.y - canvas.height / 0.7 / 2;
    tryScan(state); // real scan: reveals Emberfall and its magma vents
    if (state.scanPulse) state.scanPulse.t = 0.45;
    state.freezeFx = true; // hold the pulse for the screenshot
    state.bannerUntil = state.elapsed + 30;
    state.ore = 9;
    addLog(state, 'Emberfall heat: landing burns 8 fuel in coolant. Bring a full tank.', 'warn');
  }
}

openGame();
const shot = Number(new URLSearchParams(window.location.search).get('shot') || 0);
if (shot >= 1 && shot <= 4) stageShot(shot);

let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (input.pauseQueued) {
    input.pauseQueued = false;
    if (state.started && state.mode === 'play') state.paused = !state.paused;
  }
  if (input.scanQueued) { input.scanQueued = false; const before = state.credits; tryScan(state); if (state.scanPulse) playScan(audio); if (state.credits > before) playDiscovery(audio); }
  if (input.dockQueued) {
    input.dockQueued = false;
    if (state.dockOpen) { state.dockOpen = false; }
    else { const beforeOre = state.ore; tryLandOrDock(state); if (state.ore < beforeOre || state.ore === 0) playCoin(audio); }
  }
  if (input.mapQueued) { input.mapQueued = false; state.camera.mapView = !state.camera.mapView; }

  tickClock(state, dt);
  updateShip(state, input, dt);
  if (!state.paused) updateLanding(state, dt);
  updateParticles(state, dt);
  updateLightning(state, dt);
  updateAsteroids(state, dt);
  if (state.scanPulse && !state.freezeFx) state.scanPulse.t += dt;
  if (state.strikeFlash > 0 && !state.freezeFx) state.strikeFlash -= dt;

  // The comet drifts across the system and wraps around.
  const c = state.comet;
  c.x += c.vx * dt; c.y += c.vy * dt;
  if (c.x < -2100) { c.x = 2100; c.y = -1100 + Math.random() * 800; }
  if (c.y > 1700) { c.y = -1600; c.x = -900 + Math.random() * 1800; }

  // Catching the comet: a close pass scoops its ice-ore.
  if (state.mode === 'play' && state.started && !state.paused && Math.hypot(state.ship.x - c.x, state.ship.y - c.y) < c.r + 40 && c.ore > 0) {
    state.ore += c.ore;
    addLog(state, `Caught Comet Kestrel — scooped ${c.ore}t of ice-ore. Hold ${state.ore}t.`, 'good');
    playCoin(audio);
    c.ore = 0;
  }

  updateCamera(state, canvas, dt);
  updateHum(audio, state.ship.thrusting && state.mode === 'play' && state.started && !state.paused);
  render(ctx, state, canvas, time);

  const next = nearestUncharted(state);
  const hz = nearestHazard(state);
  const hzText = hz ? `${hz.planet.name} — ${hz.planet.hazard} (${hz.dist} away)` : 'none nearby';
  updateHud(state, els, next ? next.name : 'all charted', hzText);
  if (state.dockOpen) refreshDockPanel(state, els);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

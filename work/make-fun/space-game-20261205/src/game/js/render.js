// render.js — everything the player sees on the canvas: the parallax starfield,
// the glowing star, each world's surface, the Dock, the comet, the Prospector
// herself, thrust flame, scan pulses and range guides.

import { SCAN_RANGE, LAND_RANGE, DOCK_RANGE } from './scan.js';

export function render(ctx, state, canvas, time) {
  const cam = state.camera;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawStarfield(ctx, state, canvas, time);
  ctx.save();
  ctx.translate(-cam.x * cam.zoom, -cam.y * cam.zoom);
  ctx.scale(cam.zoom, cam.zoom);

  drawStar(ctx, state.star, time);
  for (const p of state.planets) drawPlanet(ctx, p, state, time);
  drawDock(ctx, state.dock, state, time);
  drawComet(ctx, state.comet, time);
  drawScanPulse(ctx, state);
  drawAutopilot(ctx, state);
  drawShip(ctx, state, time);
  drawParticles(ctx, state);
  ctx.restore();

  drawVignette(ctx, canvas);
}

function drawStarfield(ctx, state, canvas, time) {
  const cam = state.camera;
  for (const s of state.stars) {
    const par = 0.25 + s.layer * 0.25;
    const sx = ((s.x - cam.x * par) % 5200 + 5200) % 5200 - 2600;
    const sy = ((s.y - cam.y * par) % 3800 + 3800) % 3800 - 1900;
    const px = sx * cam.zoom + canvas.width / 2;
    const py = sy * cam.zoom + canvas.height / 2;
    if (px < -4 || py < -4 || px > canvas.width + 4 || py > canvas.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.6 + s.tw);
    ctx.globalAlpha = tw * (0.35 + s.layer * 0.25);
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe0ff';
    ctx.beginPath();
    ctx.arc(px, py, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, star, time) {
  const pulse = 1 + 0.02 * Math.sin(time * 0.8);
  const g = ctx.createRadialGradient(star.x, star.y, star.r * 0.2, star.x, star.y, star.r * 3.2);
  g.addColorStop(0, 'rgba(255, 214, 130, 0.85)');
  g.addColorStop(0.35, 'rgba(255, 170, 80, 0.28)');
  g.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(star.x - 20, star.y - 20, 10, star.x, star.y, star.r * pulse);
  core.addColorStop(0, '#fff6d8');
  core.addColorStop(0.6, '#ffc85e');
  core.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '700 26px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(star.name, star.x, star.y + star.r + 44);
}

function drawPlanet(ctx, p, state, time) {
  // Atmosphere halo.
  const halo = ctx.createRadialGradient(p.x, p.y, p.r * 0.8, p.x, p.y, p.r * 1.45);
  halo.addColorStop(0, hexA(p.color, 0.28));
  halo.addColorStop(1, hexA(p.color, 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Rings for the ringed giant.
  if (p.ringTilt) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ringTilt);
    ctx.strokeStyle = 'rgba(232, 201, 106, 0.75)';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.75, p.r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 230, 160, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Body with day side and surface detail.
  const body = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.1, p.x, p.y, p.r);
  body.addColorStop(0, p.color);
  body.addColorStop(0.75, p.color);
  body.addColorStop(1, p.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.clip();
  for (const s of p.spots) {
    const sx = p.x + Math.cos(s.a) * s.d * p.r;
    const sy = p.y + Math.sin(s.a) * s.d * p.r;
    ctx.fillStyle = hexA(p.dark, 0.55);
    ctx.beginPath();
    ctx.arc(sx, sy, s.r * p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Terminator shadow on the far side.
  const sh = ctx.createLinearGradient(p.x - p.r, p.y, p.x + p.r, p.y);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(2,4,12,0.5)');
  ctx.fillStyle = sh;
  ctx.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
  ctx.restore();

  // Label + status chips.
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y - p.r - 16);
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#b9c9ec';
  const status = p.scanned
    ? `charted · ${p.oreLeft}t ore · ${p.kind}`
    : p.revealed ? `ground ${['—', 'Poor', 'Fair', 'Rich', 'Very rich', 'Legendary'][p.richness]} · ${p.kind}` : p.kind;
  ctx.fillText(status, p.x, p.y + p.r + 30);
  if (p.scanned) {
    ctx.fillStyle = '#5fe08a';
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillText('✓ CHARTED', p.x, p.y + p.r + 52);
  }

  // Scan range guide when the ship is close enough to scan.
  const d = Math.hypot(state.ship.x - p.x, state.ship.y - p.y) - p.r;
  if (d < SCAN_RANGE + 60 && state.mode === 'play') {
    ctx.strokeStyle = d < SCAN_RANGE ? 'rgba(95, 224, 138, 0.5)' : 'rgba(160, 190, 255, 0.22)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + SCAN_RANGE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawDock(ctx, dock, state, time) {
  const bob = Math.sin(time * 1.2) * 3;
  ctx.save();
  ctx.translate(dock.x, dock.y + bob);
  ctx.strokeStyle = '#9ec2ff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, dock.r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#12204a';
  ctx.beginPath(); ctx.arc(0, 0, dock.r - 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-dock.r - 26, 0); ctx.lineTo(-dock.r + 4, 0);
  ctx.moveTo(dock.r - 4, 0); ctx.lineTo(dock.r + 26, 0);
  ctx.moveTo(0, -dock.r - 18); ctx.lineTo(0, -dock.r + 4);
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(dock.name, dock.x, dock.y + dock.r + 34);
  ctx.font = '13px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('sell ore · refuel', dock.x, dock.y + dock.r + 54);
  const d = Math.hypot(state.ship.x - dock.x, state.ship.y - dock.y) - dock.r;
  if (d < DOCK_RANGE + 60 && state.mode === 'play') {
    ctx.strokeStyle = 'rgba(255, 210, 122, 0.5)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(dock.x, dock.y, dock.r + DOCK_RANGE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawComet(ctx, comet, time) {
  const tail = 90 + 20 * Math.sin(time * 2);
  const g = ctx.createLinearGradient(comet.x, comet.y, comet.x - comet.vx * 2.4, comet.y - comet.vy * 2.4);
  g.addColorStop(0, 'rgba(190, 225, 255, 0.7)');
  g.addColorStop(1, 'rgba(190, 225, 255, 0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(comet.x, comet.y);
  ctx.lineTo(comet.x - comet.vx * 2.4, comet.y - comet.vy * 2.4);
  ctx.stroke();
  ctx.fillStyle = '#d8ecff';
  ctx.beginPath();
  ctx.arc(comet.x, comet.y, comet.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COMET KESTREL', comet.x, comet.y - comet.r - 12);
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.fillStyle = '#b9c9ec';
  ctx.fillText('drifting ice · 6t ore if you catch it', comet.x, comet.y + comet.r + 24);
}

function drawScanPulse(ctx, state) {
  if (!state.scanPulse) return;
  const age = state.scanPulse.t;
  if (age > 1.1) { state.scanPulse = null; return; }
  const r = 60 + age * 620;
  ctx.strokeStyle = `rgba(95, 224, 138, ${0.85 * (1 - age / 1.1)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(state.scanPulse.x, state.scanPulse.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(95, 224, 138, ${0.4 * (1 - age / 1.1)})`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(state.scanPulse.x, state.scanPulse.y, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
}

function drawAutopilot(ctx, state) {
  if (!state.autopilot) return;
  ctx.strokeStyle = 'rgba(255, 210, 122, 0.55)';
  ctx.setLineDash([10, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(state.autopilot.x, state.autopilot.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd27a';
  ctx.beginPath();
  ctx.arc(state.autopilot.x, state.autopilot.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`COURSE: ${state.autopilot.label}`, state.autopilot.x, state.autopilot.y - 16);
}

function drawShip(ctx, state, time) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame while thrusting.
  if (ship.thrusting && state.mode === 'play') {
    const flick = 26 + Math.random() * 18;
    const fg = ctx.createLinearGradient(0, 12, 0, 12 + flick);
    fg.addColorStop(0, 'rgba(255, 230, 150, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 150, 60, 0.8)');
    fg.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-7, 12); ctx.lineTo(0, 12 + flick); ctx.lineTo(7, 12);
    ctx.closePath(); ctx.fill();
  }

  // The Prospector: a dart hull, swept wings, amber stripe, glass cockpit.
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(0, -22); ctx.lineTo(7, 6); ctx.lineTo(16, 14); ctx.lineTo(8, 10);
  ctx.lineTo(5, 14); ctx.lineTo(-5, 14); ctx.lineTo(-8, 10); ctx.lineTo(-16, 14);
  ctx.lineTo(-7, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(-2, -14, 4, 22);
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.ellipse(0, -8, 4.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a3f6e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -22); ctx.lineTo(7, 6); ctx.lineTo(16, 14); ctx.lineTo(8, 10);
  ctx.lineTo(5, 14); ctx.lineTo(-5, 14); ctx.lineTo(-8, 10); ctx.lineTo(-16, 14);
  ctx.lineTo(-7, 6); ctx.closePath(); ctx.stroke();
  ctx.restore();

  // Engine glow + name tag.
  if (ship.thrusting && state.mode === 'play') {
    const glow = ctx.createRadialGradient(ship.x, ship.y, 2, ship.x, ship.y, 42);
    glow.addColorStop(0, 'rgba(255, 200, 100, 0.35)');
    glow.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 42, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PROSPECTOR', ship.x, ship.y - 34);
}

function drawParticles(ctx, state) {
  if (!state.particles) return;
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.hot ? '#ffc85e' : '#7fa8e8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVignette(ctx, canvas) {
  const g = ctx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.45,
    canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

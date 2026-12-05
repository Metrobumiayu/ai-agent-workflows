// planetart.js — each world paints differently, so the six worlds read as
// six places, not six recolored dots: desert dunes, ocean swirls, lava rivers,
// ice caps, storm bands, and the ringed giant's bands and great spot.

export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

// Paints one planet's body (inside its own clip) with its signature features.
export function paintPlanetSurface(ctx, p, time) {
  const r = p.r;
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();

  if (p.name === 'THALASSA') {
    // Ocean: slow swirling currents.
    for (let i = 0; i < 5; i++) {
      const a = time * 0.12 + (i * Math.PI * 2) / 5;
      ctx.strokeStyle = 'rgba(190, 235, 255, 0.35)';
      ctx.lineWidth = 5 + i;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r * 0.3, p.y + Math.sin(a) * r * 0.3, r * (0.35 + i * 0.13), a, a + 2.2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.beginPath(); ctx.ellipse(p.x - r * 0.3, p.y - r * 0.45, r * 0.5, r * 0.16, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (p.name === 'EMBERFALL') {
    // Lava: glowing rivers that pulse, plus dark basalt plates.
    for (let i = 0; i < 4; i++) {
      const y = -r * 0.6 + i * r * 0.42;
      const glow = 0.5 + 0.3 * Math.sin(time * 2 + i * 1.7);
      ctx.strokeStyle = `rgba(255, ${140 + Math.round(60 * glow)}, 40, ${glow})`;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(p.x - r, p.y + y);
      ctx.bezierCurveTo(p.x - r * 0.3, p.y + y - 14, p.x + r * 0.3, p.y + y + 14, p.x + r, p.y + y - 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(30, 8, 4, 0.55)';
    for (const s of p.spots.slice(0, 4)) {
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(s.a) * s.d * r, p.y + Math.sin(s.a) * s.d * r, s.r * r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.name === 'FROSTBITE') {
    // Ice: bright polar caps and long crack lines.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y - r * 0.82, r * 0.62, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(p.x, p.y + r * 0.85, r * 0.5, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120, 180, 230, 0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x - r * 0.7 + i * r * 0.5, p.y - r * 0.5);
      ctx.lineTo(p.x - r * 0.4 + i * r * 0.45, p.y + r * 0.6);
      ctx.stroke();
    }
  } else if (p.name === 'TEMPESTRA') {
    // Storm: rotating spiral bands around a calm eye.
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(time * 0.15 + p.spin);
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(220, 200, 255, 0.4)' : 'rgba(60, 35, 120, 0.5)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, r * (0.25 + i * 0.13), 0.4, 2.6);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(240, 230, 255, 0.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(154, 127, 232, 0.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.09, 0, Math.PI * 2); ctx.fill();
  } else if (p.name === 'AURELIA') {
    // Ringed giant: horizontal bands and one great storm spot.
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 225, 150, 0.28)' : 'rgba(140, 95, 40, 0.30)';
      ctx.fillRect(p.x - r, p.y - r + i * (r * 2 / 6), r * 2, r * 2 / 6);
    }
    const spotX = p.x + r * 0.3 + Math.sin(time * 0.3) * 4;
    ctx.fillStyle = 'rgba(220, 110, 60, 0.85)';
    ctx.beginPath(); ctx.ellipse(spotX, p.y + r * 0.35, r * 0.24, r * 0.13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 190, 120, 0.7)';
    ctx.beginPath(); ctx.ellipse(spotX, p.y + r * 0.35, r * 0.14, r * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // VESKAR — dust desert: dune arcs and crater shadows.
    ctx.strokeStyle = 'rgba(255, 220, 170, 0.35)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(p.x - r * 0.2, p.y - r * 0.5 + i * r * 0.4, r * 0.7, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = hexA(p.dark, 0.55);
    for (const s of p.spots) {
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(s.a) * s.d * r, p.y + Math.sin(s.a) * s.d * r, s.r * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Terminator shadow on the far side, shared by every world.
  const sh = ctx.createLinearGradient(p.x - r, p.y, p.x + r, p.y);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(2,4,12,0.5)');
  ctx.fillStyle = sh;
  ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  ctx.restore();
}

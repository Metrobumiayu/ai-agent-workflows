// audio.js — tiny synthesized sound effects (WebAudio, no audio files) plus a
// slow ambient music loop: a low drone and a wandering pentatonic pad that
// keeps the Reach feeling alive while you fly.

export function createAudio() {
  const audio = { ctx: null, muted: false, hum: null, musicTimer: null, musicStep: 0, drone: null };
  const btn = document.getElementById('mute-btn');
  btn.addEventListener('click', () => {
    audio.muted = !audio.muted;
    btn.textContent = audio.muted ? '✕' : '♪';
    if (audio.muted) { stopHum(audio); stopMusic(audio); }
    else if (audio.ctx) startMusic(audio);
  });
  return audio;
}

function ensureCtx(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freq, dur, type = 'sine', gain = 0.12, when = 0) {
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playScan(audio) {
  tone(audio, 880, 0.12, 'sine', 0.08);
  tone(audio, 1320, 0.18, 'sine', 0.08, 0.09);
}

export function playDiscovery(audio) {
  tone(audio, 523, 0.16, 'triangle', 0.12);
  tone(audio, 659, 0.16, 'triangle', 0.12, 0.12);
  tone(audio, 784, 0.28, 'triangle', 0.12, 0.24);
  tone(audio, 1046, 0.34, 'sine', 0.09, 0.36);
}

export function playCoin(audio) {
  tone(audio, 1567, 0.09, 'square', 0.05);
  tone(audio, 2093, 0.14, 'square', 0.05, 0.07);
}

export function playThud(audio) {
  tone(audio, 140, 0.18, 'sine', 0.14);
}

export function playZap(audio) {
  tone(audio, 2200, 0.08, 'sawtooth', 0.05);
  tone(audio, 180, 0.22, 'sawtooth', 0.08, 0.02);
}

// Ambient loop: a soft drone plus one slow pad note every 2.4 seconds from a
// minor pentatonic walk, so the music never repeats the same bar twice.
const PAD_NOTES = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
const PAD_WALK = [0, 2, 4, 3, 5, 4, 6, 3, 1, 2, 4, 6, 5, 2, 0, 3];

export function startMusic(audio) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.musicTimer) return;
  try {
    const drone = ctx.createOscillator();
    const dg = ctx.createGain();
    drone.type = 'sine';
    drone.frequency.setValueAtTime(55, ctx.currentTime);
    dg.gain.setValueAtTime(0.035, ctx.currentTime);
    drone.connect(dg).connect(ctx.destination);
    drone.start();
    audio.drone = drone;
  } catch { /* music is optional */ }
  audio.musicTimer = setInterval(() => {
    if (audio.muted) return;
    const note = PAD_NOTES[PAD_WALK[audio.musicStep % PAD_WALK.length]];
    audio.musicStep++;
    tone(audio, note, 2.2, 'sine', 0.045);
    tone(audio, note * 1.5, 2.0, 'triangle', 0.02, 0.1);
  }, 2400);
}

export function stopMusic(audio) {
  if (audio.musicTimer) { clearInterval(audio.musicTimer); audio.musicTimer = null; }
  if (audio.drone) { try { audio.drone.stop(); } catch { /* already stopped */ } audio.drone = null; }
}

function stopHum(audio) {
  if (audio.hum) { try { audio.hum.stop(); } catch { /* already stopped */ } audio.hum = null; }
}

export function updateHum(audio, thrusting) {
  const ctx = ensureCtx(audio);
  if (!ctx) { stopHum(audio); return; }
  if (thrusting && !audio.hum) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, ctx.currentTime);
    g.gain.setValueAtTime(0.035, ctx.currentTime);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    audio.hum = osc;
  } else if (!thrusting && audio.hum) {
    stopHum(audio);
  }
}

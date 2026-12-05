// audio.js — tiny synthesized sound effects (WebAudio, no audio files):
// a scan chirp, a discovery chime, a coin clink, a soft thrust hum.

export function createAudio() {
  const audio = { ctx: null, muted: false, hum: null };
  const btn = document.getElementById('mute-btn');
  btn.addEventListener('click', () => {
    audio.muted = !audio.muted;
    btn.textContent = audio.muted ? '✕' : '♪';
    if (audio.muted) stopHum(audio);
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

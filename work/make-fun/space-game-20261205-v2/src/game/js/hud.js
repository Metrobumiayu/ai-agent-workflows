// hud.js — the DOM readouts: fuel gauge, ore, credits, the charter progress
// bar, clock, charted count, fitted upgrades, the expedition log, the
// discovery banner, toasts, the hint bar, and the end screen.

import { formatClock, GOAL_CREDITS, charterPct } from './state.js';
import { UPGRADES } from './state.js';

export function bindHud(state) {
  return {
    fuelFill: document.getElementById('fuel-fill'),
    fuelNum: document.getElementById('fuel-num'),
    oreNum: document.getElementById('ore-num'),
    creditsNum: document.getElementById('credits-num'),
    charterNum: document.getElementById('charter-num'),
    charterFill: document.getElementById('charter-fill'),
    charterPct: document.getElementById('charter-pct'),
    timeNum: document.getElementById('time-num'),
    chartedNum: document.getElementById('charted-num'),
    upgradesNum: document.getElementById('upgrades-num'),
    targetName: document.getElementById('target-name'),
    hazardName: document.getElementById('hazard-name'),
    logList: document.getElementById('log-list'),
    banner: document.getElementById('discovery-banner'),
    bannerTitle: document.getElementById('discovery-title'),
    bannerSub: document.getElementById('discovery-sub'),
    toast: document.getElementById('toast'),
    hintBar: document.getElementById('hint-bar'),
    dockPanel: document.getElementById('dock-panel'),
    dockOre: document.getElementById('dock-ore'),
    dockOreValue: document.getElementById('dock-ore-value'),
    dockFuel: document.getElementById('dock-fuel'),
    sellBtn: document.getElementById('sell-btn'),
    fuel25Btn: document.getElementById('fuel25-btn'),
    fuelFullBtn: document.getElementById('fuel-full-btn'),
    leaveDockBtn: document.getElementById('leave-dock-btn'),
    introScreen: document.getElementById('intro-screen'),
    pauseScreen: document.getElementById('pause-screen'),
    endScreen: document.getElementById('end-screen'),
    endTitle: document.getElementById('end-title'),
    endBody: document.getElementById('end-body'),
    endStats: document.getElementById('end-stats'),
    scanBtn: document.getElementById('scan-btn'),
    dockBtn: document.getElementById('dock-btn'),
    mapBtn: document.getElementById('map-btn'),
  };
}

export function updateHud(state, els, nearestName, nearestHazardText) {
  const fuelPct = Math.max(0, (state.fuel / state.fuelMax) * 100);
  els.fuelFill.style.width = `${fuelPct}%`;
  els.fuelFill.classList.toggle('low', fuelPct < 25);
  els.fuelNum.textContent = String(Math.round(state.fuel));
  els.oreNum.textContent = String(state.ore);
  els.creditsNum.textContent = String(state.credits);
  els.charterNum.textContent = `${state.credits}/${GOAL_CREDITS}`;
  els.charterFill.style.width = `${charterPct(state)}%`;
  els.charterPct.textContent = `${charterPct(state)}%`;
  els.timeNum.textContent = formatClock(state.timeLeft);
  els.chartedNum.textContent = `${state.charted}/${state.planets.length}`;
  const owned = Object.keys(UPGRADES).filter((k) => state.upgrades[k]);
  const shortCode = { tank: 'TNK', scanner: 'SCN', engine: 'ION' };
  els.upgradesNum.textContent = owned.length === 0 ? '—' : owned.map((k) => shortCode[k]).join(' · ');
  if (nearestName) els.targetName.textContent = nearestName;
  if (nearestHazardText) els.hazardName.textContent = nearestHazardText;

  // Log: rebuild only when it changed.
  if (updateHud._logLen !== state.log.length || updateHud._logTop !== state.log[0]?.text) {
    updateHud._logLen = state.log.length;
    updateHud._logTop = state.log[0]?.text;
    els.logList.innerHTML = state.log.map((e) => {
      const mm = String(Math.floor(e.t / 60)).padStart(2, '0');
      const ss = String(Math.floor(e.t % 60)).padStart(2, '0');
      return `<li class="${e.kind}"><span class="t">${mm}:${ss}</span>${escapeHtml(e.text)}</li>`;
    }).join('');
  }

  // Discovery banner.
  if (state.banner && state.elapsed < state.bannerUntil) {
    els.banner.classList.remove('hidden');
    els.bannerTitle.textContent = state.banner.title;
    els.bannerSub.textContent = state.banner.sub;
  } else {
    els.banner.classList.add('hidden');
  }

  // Toast.
  if (state.toast && state.elapsed < state.toastUntil) {
    els.toast.textContent = state.toast;
    els.toast.classList.add('show');
  } else {
    els.toast.classList.remove('show');
  }

  // Contextual hint bar.
  if (state.hint && state.elapsed < state.hintUntil && state.started) {
    els.hintBar.innerHTML = state.hint;
    els.hintBar.classList.remove('hidden');
  } else {
    els.hintBar.classList.add('hidden');
  }

  // Dock panel visibility.
  if (state.dockOpen) els.dockPanel.classList.remove('hidden');
  else els.dockPanel.classList.add('hidden');

  // Intro / pause overlays.
  if (state.started) els.introScreen.classList.add('hidden');
  else els.introScreen.classList.remove('hidden');
  if (state.paused && state.started && state.mode === 'play') els.pauseScreen.classList.remove('hidden');
  else els.pauseScreen.classList.add('hidden');

  // Buttons reflect what is possible right now.
  const busy = state.mode !== 'play' || !!state.landing || state.dockOpen || !state.started || state.paused;
  els.scanBtn.disabled = busy;
  els.dockBtn.disabled = busy;

  // End screen.
  if (state.mode === 'won' || state.mode === 'lost') {
    els.endScreen.classList.remove('hidden');
    els.endTitle.textContent = state.mode === 'won' ? '✦ CHARTER COMPLETE ✦' : 'MISSION OVER';
    els.endBody.textContent = state.endReason;
    els.endStats.textContent =
      `Worlds charted ${state.charted}/${state.planets.length} · ore mined ${state.mined}t · scans ${state.scans} · upgrades ${owned.length}/3 · final balance ${state.credits} cr (charter ${GOAL_CREDITS} cr)`;
  } else {
    els.endScreen.classList.add('hidden');
  }
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// hud.js — the DOM readouts: fuel gauge, ore, credits, clock, charted count,
// the expedition log, the discovery banner, toasts and the end screen.

import { formatClock, GOAL_CREDITS } from './state.js';

export function bindHud(state) {
  const els = {
    fuelFill: document.getElementById('fuel-fill'),
    fuelNum: document.getElementById('fuel-num'),
    oreNum: document.getElementById('ore-num'),
    creditsNum: document.getElementById('credits-num'),
    timeNum: document.getElementById('time-num'),
    chartedNum: document.getElementById('charted-num'),
    targetName: document.getElementById('target-name'),
    logList: document.getElementById('log-list'),
    banner: document.getElementById('discovery-banner'),
    bannerTitle: document.getElementById('discovery-title'),
    bannerSub: document.getElementById('discovery-sub'),
    toast: document.getElementById('toast'),
    endScreen: document.getElementById('end-screen'),
    endTitle: document.getElementById('end-title'),
    endBody: document.getElementById('end-body'),
    endStats: document.getElementById('end-stats'),
    scanBtn: document.getElementById('scan-btn'),
    dockBtn: document.getElementById('dock-btn'),
    mapBtn: document.getElementById('map-btn'),
  };
  return els;
}

export function updateHud(state, els, nearestName) {
  const fuelPct = Math.max(0, (state.fuel / state.fuelMax) * 100);
  els.fuelFill.style.width = `${fuelPct}%`;
  els.fuelFill.classList.toggle('low', fuelPct < 25);
  els.fuelNum.textContent = String(Math.round(state.fuel));
  els.oreNum.textContent = String(state.ore);
  els.creditsNum.textContent = String(state.credits);
  els.timeNum.textContent = formatClock(state.timeLeft);
  els.chartedNum.textContent = `${state.charted}/${state.planets.length}`;
  if (nearestName) els.targetName.textContent = nearestName;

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

  // Buttons reflect what is possible right now.
  els.scanBtn.disabled = state.mode !== 'play' || !!state.landing;
  els.dockBtn.disabled = state.mode !== 'play' || !!state.landing;

  // End screen.
  if (state.mode === 'won' || state.mode === 'lost') {
    els.endScreen.classList.remove('hidden');
    els.endTitle.textContent = state.mode === 'won' ? '✦ CHARTER COMPLETE ✦' : 'MISSION OVER';
    els.endBody.textContent = state.endReason;
    els.endStats.textContent =
      `Worlds charted ${state.charted}/${state.planets.length} · ore mined ${state.mined}t · scans ${state.scans} · final balance ${state.credits} cr (charter ${GOAL_CREDITS} cr)`;
  } else {
    els.endScreen.classList.add('hidden');
  }
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

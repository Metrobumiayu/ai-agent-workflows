// dock.js — the Orbital Dock trade panel: sell ore, buy fuel by the chunk or
// fill the tank, and fit one of three ship upgrades. Every purchase is a
// route decision: credits spent here are credits off the charter.

import { ORE_PRICE, REFUEL_CHUNK, REFUEL_PRICE, UPGRADES, addLog, showBanner, showToast, checkWin, BASE_FUEL_MAX } from './state.js';
import { closeDock } from './actions.js';

export function sellOre(state) {
  if (state.ore <= 0) { showToast(state, 'Hold is empty — nothing to sell. Mine a world first.'); return 0; }
  const earned = state.ore * ORE_PRICE;
  state.credits += earned;
  addLog(state, `Docked — sold ${state.ore}t ore for ${earned} cr. Balance ${state.credits} cr.`, 'good');
  state.ore = 0;
  showBanner(state, `+${earned} cr — ORE SOLD`, `Balance ${state.credits} cr · charter ${state.credits}/150 cr`);
  checkWin(state);
  return earned;
}

export function buyFuel(state, chunks) {
  const missing = state.fuelMax - state.fuel;
  if (missing < 1) { showToast(state, 'Tank is already full.'); return 0; }
  const want = chunks * REFUEL_CHUNK;
  const affordable = Math.min(Math.floor(missing / REFUEL_CHUNK), Math.floor(state.credits / REFUEL_PRICE));
  const buy = Math.min(chunks, affordable);
  if (buy <= 0) {
    showToast(state, `Fuel is ${REFUEL_PRICE} cr per ${REFUEL_CHUNK} — not enough credits.`);
    addLog(state, `Dock offers fuel at ${REFUEL_PRICE} cr per ${REFUEL_CHUNK} — not enough credits to buy any.`, 'warn');
    return 0;
  }
  const fuelBought = buy * REFUEL_CHUNK;
  const cost = buy * REFUEL_PRICE;
  state.fuel = Math.min(state.fuelMax, state.fuel + fuelBought);
  state.credits -= cost;
  addLog(state, `Refuelled ${fuelBought} fuel for ${cost} cr. Tank ${Math.round(state.fuel)}/${state.fuelMax}.`);
  return fuelBought;
}

export function buyFuelFull(state) {
  const missing = state.fuelMax - state.fuel;
  const chunks = Math.ceil(missing / REFUEL_CHUNK);
  return buyFuel(state, chunks);
}

export function buyUpgrade(state, key) {
  const up = UPGRADES[key];
  if (!up) return false;
  if (state.upgrades[key]) { showToast(state, `${up.name} is already fitted.`); return false; }
  if (state.credits < up.price) {
    showToast(state, `${up.name} costs ${up.price} cr — you have ${state.credits} cr.`);
    return false;
  }
  state.credits -= up.price;
  state.upgrades[key] = true;
  if (key === 'tank') {
    state.fuelMax = BASE_FUEL_MAX + 50;
    state.fuel = Math.min(state.fuelMax, state.fuel + 50);
  }
  addLog(state, `Fitted ${up.name} for ${up.price} cr. ${up.blurb}`, 'good');
  showBanner(state, `${up.name} FITTED`, up.blurb);
  return true;
}

// Wires the dock panel's buttons to the state. Called once at boot.
export function bindDockPanel(state, els) {
  els.sellBtn.addEventListener('click', () => { sellOre(state); refreshDockPanel(state, els); });
  els.fuel25Btn.addEventListener('click', () => { buyFuel(state, 1); refreshDockPanel(state, els); });
  els.fuelFullBtn.addEventListener('click', () => { buyFuelFull(state); refreshDockPanel(state, els); });
  for (const btn of document.querySelectorAll('#dock-card [data-upgrade]')) {
    btn.addEventListener('click', () => { buyUpgrade(state, btn.dataset.upgrade); refreshDockPanel(state, els); });
  }
  els.leaveDockBtn.addEventListener('click', () => closeDock(state));
}

export function refreshDockPanel(state, els) {
  els.dockOre.textContent = `${state.ore}t ore in hold`;
  els.dockOreValue.textContent = state.ore > 0 ? `worth ${state.ore * ORE_PRICE} cr` : 'mine a world first';
  els.dockFuel.textContent = `Tank ${Math.round(state.fuel)} / ${state.fuelMax}`;
  els.sellBtn.disabled = state.ore <= 0;
  els.fuel25Btn.disabled = state.fuel >= state.fuelMax - 0.5 || state.credits < REFUEL_PRICE;
  els.fuelFullBtn.disabled = state.fuel >= state.fuelMax - 0.5 || state.credits < REFUEL_PRICE;
  for (const key of Object.keys(UPGRADES)) {
    const card = document.getElementById(`up-${key}`);
    const btn = card.querySelector('button');
    if (state.upgrades[key]) {
      card.classList.add('owned');
      btn.textContent = '✓ FITTED';
      btn.disabled = true;
    } else {
      btn.textContent = `BUY · ${UPGRADES[key].price} cr`;
      btn.disabled = state.credits < UPGRADES[key].price;
    }
  }
}

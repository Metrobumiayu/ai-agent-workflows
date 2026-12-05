// input.js — keyboard and mouse: thrust keys, action keys, pause, and
// clicking a world (or the Dock) to set an autopilot course.

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    scanQueued: false, dockQueued: false, mapQueued: false,
    pauseQueued: false,
  };
}

export function bindInput(input, canvas, onWorldClick) {
  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code] !== undefined) { input[keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Space') { input.scanQueued = true; e.preventDefault(); }
    if (e.code === 'KeyE') { input.dockQueued = true; }
    if (e.code === 'KeyM') { input.mapQueued = true; }
    if (e.code === 'KeyP' || e.code === 'Escape') { input.pauseQueued = true; }
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code] !== undefined) input[keyMap[e.code]] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    onWorldClick(x, y);
  });
}

// Translate a canvas click into world coordinates and find what was clicked.
export function pickTarget(state, canvas, px, py) {
  const cam = state.camera;
  const wx = px / cam.zoom + cam.x;
  const wy = py / cam.zoom + cam.y;
  for (const p of state.planets) {
    if (Math.hypot(wx - p.x, wy - p.y) < p.r + 26) {
      return { x: p.x, y: p.y, label: p.name, arrive: p.r + 120 };
    }
  }
  const d = state.dock;
  if (Math.hypot(wx - d.x, wy - d.y) < d.r + 40) {
    return { x: d.x, y: d.y, label: d.name, arrive: d.r + 90 };
  }
  return null;
}

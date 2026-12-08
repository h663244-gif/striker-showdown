// Keyboard + mouse state for the live game. The simulation reads one
// plain object per step: { mx, my, charging, release, aimX, aimY }.
// Edge flags (release, enter, clicked) are consumed by the main loop
// after each step, so a press fires exactly once. Touch drags aim and
// a touch hold charges, mirroring the mouse, for trackpads and tablets.

export function attachInput(canvas) {
  const state = {
    left: false,
    right: false,
    up: false,
    down: false,
    charging: false,
    released: false,
    aimX: null,
    aimY: null,
    enter: false,
    clicked: false,
  };

  const downKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

  function aimFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    state.aimX = ((event.clientX - rect.left) / rect.width) * 1280;
    state.aimY = ((event.clientY - rect.top) / rect.height) * 720;
  }

  window.addEventListener('keydown', (event) => {
    if (downKeys.has(event.code)) event.preventDefault();
    if (event.code === 'Enter') state.enter = true;
    if (event.code === 'KeyA' || event.code === 'ArrowLeft') state.left = true;
    if (event.code === 'KeyD' || event.code === 'ArrowRight') state.right = true;
    if (event.code === 'KeyW' || event.code === 'ArrowUp') state.up = true;
    if (event.code === 'KeyS' || event.code === 'ArrowDown') state.down = true;
    if (event.code === 'Space') state.charging = true;
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'KeyA' || event.code === 'ArrowLeft') state.left = false;
    if (event.code === 'KeyD' || event.code === 'ArrowRight') state.right = false;
    if (event.code === 'KeyW' || event.code === 'ArrowUp') state.up = false;
    if (event.code === 'KeyS' || event.code === 'ArrowDown') state.down = false;
    if (event.code === 'Space') {
      if (state.charging) state.released = true;
      state.charging = false;
    }
  });

  window.addEventListener('blur', () => {
    state.left = state.right = state.up = state.down = false;
    state.charging = false;
  });

  canvas.addEventListener('mousemove', aimFromEvent);

  canvas.addEventListener('mousedown', (event) => {
    event.preventDefault();
    state.charging = true;
    aimFromEvent(event);
  });

  window.addEventListener('mouseup', () => {
    if (state.charging) state.released = true;
    state.charging = false;
  });

  canvas.addEventListener('click', () => {
    state.clicked = true;
  });

  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    state.charging = true;
    aimFromEvent(event.touches[0]);
  }, { passive: false });

  canvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    aimFromEvent(event.touches[0]);
  }, { passive: false });

  canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
    if (state.charging) state.released = true;
    state.charging = false;
    state.clicked = true;
  }, { passive: false });

  return state;
}

// The movement vector for this step, normalised.
export function moveVector(state) {
  const mx = (state.right ? 1 : 0) - (state.left ? 1 : 0);
  const my = (state.down ? 1 : 0) - (state.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  if (len === 0) return { mx: 0, my: 0 };
  return { mx: mx / len, my: my / len };
}

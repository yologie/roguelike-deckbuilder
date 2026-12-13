// Kartu Takdir — mouse and keyboard, translated into game actions.
// The canvas is letterboxed by CSS, so pointer positions are scaled
// back into the 1280×720 frame before hit-testing render's regions.

import { H, W } from './config.js';

export function createInput(canvas, handlers) {
  function toFrame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toFrame(event);
    handlers.onMove(p.x, p.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toFrame(event);
    handlers.onClick(p.x, p.y, event.button === 2);
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    handlers.onKey(event.code);
  });
}

// Topmost registered region under the point, or null. Later regions
// were drawn later, so they win — cards over panels, buttons over all.
export function hitTest(ui, x, y) {
  for (let i = ui.hot.length - 1; i >= 0; i--) {
    const region = ui.hot[i];
    if (x >= region.x && x <= region.x + region.w
      && y >= region.y && y <= region.y + region.h) {
      return region.action;
    }
  }
  return null;
}

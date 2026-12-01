// Dewfall Garden — input.js
// Mouse and keyboard for the garden. Clicks are hit-tested against the
// geometry render.js computes, so what you see is what you can click.
// Keys: 1–9 select tools, arrows/WASD move the bed cursor, Enter uses the
// selected tool on the cursor bed, Space ends the day, R restarts.

import { BED_COLS, CROP_IDS, TOOLS } from './config.js';
import {
  buySeed, clearBed, compostBed, deliverOrder, endDay, harvestBed,
  plantSeed, sellAll, waterBed,
} from './crops.js';
import { computeLayout } from './render.js';

function inside(px, py, rect) {
  return px >= rect.x && px < rect.x + rect.w && py >= rect.y && py < rect.y + rect.h;
}

/** Use the selected tool on a bed. */
export function useToolOnBed(state, index) {
  const tool = state.selectedTool;
  if (tool === 'water') return waterBed(state, index);
  if (tool === 'harvest') return harvestBed(state, index);
  if (tool === 'trowel') return clearBed(state, index);
  if (tool === 'compost') return compostBed(state, index);
  if (CROP_IDS.includes(tool)) return plantSeed(state, index, tool);
  return false;
}

function selectTool(state, toolId) {
  if (!TOOLS.some((t) => t.id === toolId)) return;
  state.selectedTool = toolId;
  const tool = TOOLS.find((t) => t.id === toolId);
  state.message = `${tool.name} selected — ${tool.hint}.`;
}

/** Handle one canvas click at canvas coordinates (x, y). */
export function handleClick(state, x, y) {
  const layout = computeLayout();
  if (state.yearDone) {
    if (inside(x, y, layout.restartButton)) return 'restart';
    return null;
  }
  if (inside(x, y, layout.endDayButton)) {
    endDay(state);
    return 'endDay';
  }
  for (const buy of layout.buyButtons) {
    if (inside(x, y, buy)) {
      buySeed(state, buy.crop);
      return 'buy';
    }
  }
  if (inside(x, y, layout.sellButton)) {
    sellAll(state);
    return 'sell';
  }
  for (const d of layout.deliverButtons) {
    if (inside(x, y, d)) {
      deliverOrder(state, d.order);
      return 'deliver';
    }
  }
  for (const slot of layout.toolSlots) {
    if (inside(x, y, slot)) {
      selectTool(state, slot.tool);
      return 'tool';
    }
  }
  for (let i = 0; i < layout.beds.length; i++) {
    if (inside(x, y, layout.beds[i])) {
      state.cursorBed = i;
      useToolOnBed(state, i);
      return 'bed';
    }
  }
  return null;
}

/** Handle one key press. Returns 'restart' when a new year should begin. */
export function handleKey(state, key) {
  const k = key.length === 1 ? key.toLowerCase() : key;
  if (state.yearDone) {
    if (k === 'r') return 'restart';
    return null;
  }
  const tool = TOOLS.find((t) => t.key === k);
  if (tool) {
    selectTool(state, tool.id);
    return 'tool';
  }
  const col = state.cursorBed % BED_COLS;
  const row = Math.floor(state.cursorBed / BED_COLS);
  if (k === 'arrowleft' || k === 'a') {
    state.cursorBed = row * BED_COLS + (col + BED_COLS - 1) % BED_COLS;
    return 'cursor';
  }
  if (k === 'arrowright' || k === 'd') {
    state.cursorBed = row * BED_COLS + (col + 1) % BED_COLS;
    return 'cursor';
  }
  if (k === 'arrowup' || k === 'w') {
    state.cursorBed = ((row + 2) % 3) * BED_COLS + col;
    return 'cursor';
  }
  if (k === 'arrowdown' || k === 's') {
    state.cursorBed = ((row + 1) % 3) * BED_COLS + col;
    return 'cursor';
  }
  if (k === 'enter') {
    useToolOnBed(state, state.cursorBed);
    return 'bed';
  }
  if (k === ' ') {
    endDay(state);
    return 'endDay';
  }
  return null;
}

/** Wire a canvas element to the state; `onRestart` rebuilds the state. */
export function attachInput(canvas, getState, onRestart) {
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const state = getState();
    state.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    state.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    getState().mouse.inside = false;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    const state = getState();
    if (handleClick(state, x, y) === 'restart') onRestart();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
    const state = getState();
    if (handleKey(state, event.key) === 'restart') onRestart();
  });
}

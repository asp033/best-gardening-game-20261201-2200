// Dewfall Garden — shots.js
// Deterministic staged gardens for the screenshots, reached with
// ?shot=<name>&seed=<n>. Each state is built by hand from plain numbers —
// no randomness, no clock — so the same URL always renders the same garden.
// Every shot shows the four things the game is judged on: beds with crops
// at several growth stages, a watering can (or other tool) in hand, the
// seed and harvest inventories, and the season calendar.

import { CROP_IDS } from './config.js';
import { newGameState } from './state.js';

function setBed(state, index, type, progress, moisture, fertility, weed = false, aphid = false) {
  state.beds[index] = {
    crop: type ? { type, progress } : null,
    moisture, fertility, weed, aphid,
  };
}

function setCounts(state, seeds, harvest) {
  for (const id of CROP_IDS) {
    state.seeds[id] = seeds[id] ?? 0;
    state.harvest[id] = harvest[id] ?? 0;
  }
}

/** The cover: a summer garden in full bloom, every stage on show. */
function shotCover(state) {
  state.day = 14; // Summer, day 4 of 10
  state.coins = 132;
  state.selectedTool = 'water';
  state.mouse = { x: 700, y: 320, inside: true };
  state.cursorBed = 5;
  state.message = 'Summer sun! Tomatoes and pumpkins are drinking it in.';
  setCounts(state, { radish: 3, lettuce: 2, tomato: 4, pumpkin: 1, moonflower: 2 },
    { radish: 2, lettuce: 1, tomato: 3, pumpkin: 0, moonflower: 1 });
  const plan = [
    ['radish', 0.1], ['lettuce', 0.45], ['tomato', 0.7], ['pumpkin', 1],
    ['moonflower', 0.9], ['tomato', 1], ['lettuce', 0.2], ['pumpkin', 0.55],
    ['radish', 1], ['moonflower', 0.35], ['tomato', 0.45], [null, 0],
  ];
  plan.forEach(([type, progress], i) => {
    setBed(state, i, type, progress ?? 0, 45 + ((i * 17) % 55), 55 + ((i * 13) % 45));
  });
  state.beds[6].weed = true; // one weedy bed, half speed
  state.beds[9].aphid = true; // one aphid visit
  state.orders = [
    { crop: 'tomato', qty: 3, bonus: 12 },
    { crop: 'pumpkin', qty: 2, bonus: 15 },
  ];
  return state;
}

/** Planting: spring day 2, fresh seeds and first sprouts, seeds in hand. */
function shotPlanting(state) {
  state.day = 2; // Spring, day 2 of 10
  state.coins = 54;
  state.selectedTool = 'radish';
  state.mouse = { x: 480, y: 250, inside: true };
  state.cursorBed = 4;
  state.message = 'Spring planting! Pick a seed, click an empty bed.';
  setCounts(state, { radish: 5, lettuce: 4, tomato: 3, pumpkin: 2, moonflower: 2 },
    { radish: 0, lettuce: 0, tomato: 0, pumpkin: 0, moonflower: 0 });
  const plan = [
    ['radish', 0.05], ['lettuce', 0.3], [null, 0], ['radish', 0.4],
    [null, 0], ['lettuce', 0.1], ['tomato', 0.05], [null, 0],
    ['radish', 0.3], [null, 0], [null, 0], ['moonflower', 0.1],
  ];
  plan.forEach(([type, progress], i) => {
    setBed(state, i, type, progress ?? 0, 70 + ((i * 11) % 30), 60 + ((i * 7) % 30));
  });
  state.orders = [
    { crop: 'radish', qty: 4, bonus: 10 },
    { crop: 'lettuce', qty: 3, bonus: 8 },
  ];
  return state;
}

/** Watering: mid-summer, mixed stages, the can watering a thirsty bed. */
function shotWatering(state) {
  state.day = 17; // Summer, day 7 of 10
  state.coins = 96;
  state.selectedTool = 'water';
  state.mouse = { x: 830, y: 400, inside: true };
  state.cursorBed = 9;
  state.message = 'Watering bed 10 — dry beds do not grow!';
  setCounts(state, { radish: 2, lettuce: 3, tomato: 2, pumpkin: 1, moonflower: 3 },
    { radish: 4, lettuce: 2, tomato: 1, pumpkin: 0, moonflower: 0 });
  const plan = [
    ['tomato', 0.85], ['pumpkin', 0.6], ['lettuce', 1], ['radish', 0.5],
    ['moonflower', 0.75], ['tomato', 0.3], ['pumpkin', 0.95], ['lettuce', 0.55],
    ['radish', 0.9], ['tomato', 0.6], [null, 0], ['moonflower', 0.2],
  ];
  plan.forEach(([type, progress], i) => {
    setBed(state, i, type, progress ?? 0, 20 + ((i * 19) % 70), 50 + ((i * 11) % 50));
  });
  // The bed under the can is freshly watered and dripping.
  state.beds[9].moisture = 100;
  state.droplets = [];
  for (let i = 0; i < 7; i++) {
    state.droplets.push({ bed: 9, x: -34 + i * 11, born: 500, life: 1400 });
  }
  state.animMs = 900;
  state.orders = [
    { crop: 'lettuce', qty: 3, bonus: 11 },
    { crop: 'tomato', qty: 2, bonus: 14 },
  ];
  return state;
}

/** Harvest: autumn day 9, ripe crops everywhere, a full basket. */
function shotHarvest(state) {
  state.day = 29; // Autumn, day 9 of 10 — one day left in the season
  state.coins = 214;
  state.selectedTool = 'harvest';
  state.mouse = { x: 620, y: 300, inside: true };
  state.cursorBed = 5;
  state.message = 'Harvest day! Pick the ripe crops before the season turns.';
  setCounts(state, { radish: 1, lettuce: 1, tomato: 2, pumpkin: 0, moonflower: 4 },
    { radish: 5, lettuce: 4, tomato: 6, pumpkin: 2, moonflower: 3 });
  const plan = [
    ['pumpkin', 1], ['moonflower', 1], ['tomato', 1], ['radish', 0.7],
    ['moonflower', 1], ['pumpkin', 0.9], ['tomato', 1], ['lettuce', 1],
    ['radish', 1], ['moonflower', 0.5], ['tomato', 0.8], ['pumpkin', 1],
  ];
  plan.forEach(([type, progress], i) => {
    setBed(state, i, type, progress ?? 0, 35 + ((i * 13) % 60), 45 + ((i * 9) % 45));
  });
  state.orders = [
    { crop: 'moonflower', qty: 3, bonus: 15 },
    { crop: 'pumpkin', qty: 2, bonus: 13 },
  ];
  return state;
}

export const SHOTS = {
  cover: shotCover,
  planting: shotPlanting,
  watering: shotWatering,
  harvest: shotHarvest,
};

/**
 * Build the staged state for a shot name, or null when the name is unknown.
 * `seed` re-seeds the stream so a shot URL is fully reproducible.
 */
export function stateForShot(name, seed = 7) {
  const build = SHOTS[name];
  if (!build) return null;
  const state = newGameState(seed);
  state.shotMode = true;
  state.animMs = 900; // frozen mid-sway so the render never depends on the clock
  const staged = build(state);
  staged.animMs = 900;
  return staged;
}

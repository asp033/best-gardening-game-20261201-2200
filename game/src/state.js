// Dewfall Garden — state.js
// The garden's state: one plain object, no saves, no clock, no network.
// Randomness comes from a seeded mulberry32 stream stored on the state,
// so a fresh game and every screenshot state are exactly reproducible.

import { BED_COUNT, CROP_IDS, TUNING } from './config.js';

/** A mulberry32 step over the state's rng word; returns a float in [0, 1). */
export function nextRandom(state) {
  state.rng = (state.rng + 0x6d2b79f5) | 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** An integer in [min, max] from the state's stream. */
export function nextInt(state, min, max) {
  return min + Math.floor(nextRandom(state) * (max - min + 1));
}

export function emptyBed() {
  return {
    crop: null, // null, or { type, progress } with progress 0..1
    moisture: TUNING.startMoisture,
    fertility: TUNING.startFertility,
    weed: false,
    aphid: false,
  };
}

/** A brand-new garden on day 1 of spring. */
export function newGameState(seed = TUNING.newGameSeed) {
  const state = {
    seed,
    rng: seed | 0,
    day: 1,
    coins: TUNING.startCoins,
    seeds: { ...TUNING.startSeeds },
    harvest: {},
    beds: [],
    orders: [],
    selectedTool: 'water',
    cursorBed: 0,
    mouse: { x: 640, y: 300, inside: false },
    message: 'Welcome to Dewfall Garden! Plant seeds, water them, and harvest.',
    yearDone: false,
    totalHarvested: 0,
    totalEarned: 0,
    totalSold: 0,
    droplets: [], // transient watering animation: { bed, x, born, life }
    sparkles: [], // transient harvest animation: { bed, x, y, born, life }
    animMs: 0,
    shotMode: false,
  };
  for (const id of CROP_IDS) state.harvest[id] = 0;
  for (let i = 0; i < BED_COUNT; i++) state.beds.push(emptyBed());
  state.orders = [makeOrder(state), makeOrder(state)];
  return state;
}

/** One market order: deliver qty of a crop for its sale value plus a bonus. */
export function makeOrder(state) {
  const crop = CROP_IDS[Math.floor(nextRandom(state) * CROP_IDS.length)];
  const qty = nextInt(state, TUNING.orderQtyMin, TUNING.orderQtyMax);
  const bonus = nextInt(state, TUNING.orderBonusMin, TUNING.orderBonusMax);
  return { crop, qty, bonus };
}

/** The growth stage (0..3) of a planted crop from its progress. */
export function stageOf(progress) {
  return Math.min(3, Math.floor(progress * 4));
}

/** Is this bed's crop ready to pick? */
export function isMature(bed) {
  return bed.crop !== null && bed.crop.progress >= 1;
}

/** Coins the current harvest basket is worth if sold now. */
export function harvestValue(state, CROPS) {
  let total = 0;
  for (const id of CROP_IDS) total += state.harvest[id] * CROPS[id].sellPrice;
  return total;
}

/** A small plain snapshot for play-tests and the debug handle. */
export function snapshot(state) {
  return {
    day: state.day,
    coins: state.coins,
    seeds: { ...state.seeds },
    harvest: { ...state.harvest },
    beds: state.beds.map((b) => ({
      crop: b.crop ? `${b.crop.type}@${b.crop.progress.toFixed(2)}` : null,
      moisture: b.moisture,
      fertility: b.fertility,
      weed: b.weed,
      aphid: b.aphid,
    })),
    orders: state.orders.map((o) => ({ ...o })),
    selectedTool: state.selectedTool,
    yearDone: state.yearDone,
    totalHarvested: state.totalHarvested,
    totalEarned: state.totalEarned,
    message: state.message,
  };
}

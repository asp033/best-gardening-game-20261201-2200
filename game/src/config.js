// Dewfall Garden — config.js
// Every tuning number for the garden: crops, seasons, tools, economy.
// Nothing here reads the network or the clock; the game is deterministic.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const DAYS_PER_SEASON = 10;
export const SEASON_COUNT = 4;
export const YEAR_DAYS = DAYS_PER_SEASON * SEASON_COUNT; // 40
export const BED_COUNT = 12;
export const BED_COLS = 4;
export const BED_ROWS = 3;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7bc043', sky: '#bfe3a8' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#f7e08a' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#f2c49b' },
  { id: 'winter', name: 'Winter', color: '#7fa8c9', sky: '#c3d9ea' },
];

// Growth stages every crop is drawn through: seed, sprout, growing, mature.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature'];

export const CROPS = {
  radish: {
    id: 'radish', name: 'Radish', days: 2, seedPrice: 3, sellPrice: 8,
    season: 'spring', leaf: '#3e9b4f', fruit: '#e05252',
    blurb: 'Fast and cheap, loves spring.',
  },
  lettuce: {
    id: 'lettuce', name: 'Lettuce', days: 3, seedPrice: 4, sellPrice: 12,
    season: 'spring', leaf: '#6fbf3f', fruit: '#8fd14f',
    blurb: 'Crisp heads in three days.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', days: 5, seedPrice: 6, sellPrice: 20,
    season: 'summer', leaf: '#2f7d32', fruit: '#d9382b',
    blurb: 'Sun-hungry vines, worth the wait.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', days: 7, seedPrice: 10, sellPrice: 35,
    season: 'summer', leaf: '#3a7d2c', fruit: '#f08a1d',
    blurb: 'Slow, heavy, and very valuable.',
  },
  moonflower: {
    id: 'moonflower', name: 'Moonflower', days: 4, seedPrice: 8, sellPrice: 30,
    season: 'autumn', leaf: '#5b7fa6', fruit: '#9b7ede',
    blurb: 'Blooms best under autumn skies.',
  },
};

export const CROP_IDS = ['radish', 'lettuce', 'tomato', 'pumpkin', 'moonflower'];

export const TOOLS = [
  { id: 'water', key: '1', name: 'Watering Can', hint: 'Click a bed to water it' },
  { id: 'radish', key: '2', name: 'Radish Seed', hint: 'Click an empty bed to plant' },
  { id: 'lettuce', key: '3', name: 'Lettuce Seed', hint: 'Click an empty bed to plant' },
  { id: 'tomato', key: '4', name: 'Tomato Seed', hint: 'Click an empty bed to plant' },
  { id: 'pumpkin', key: '5', name: 'Pumpkin Seed', hint: 'Click an empty bed to plant' },
  { id: 'moonflower', key: '6', name: 'Moonflower Seed', hint: 'Click an empty bed to plant' },
  { id: 'harvest', key: '7', name: 'Harvest Basket', hint: 'Click a mature crop to pick it' },
  { id: 'trowel', key: '8', name: 'Trowel', hint: 'Click a bed to pull weeds / shoo aphids' },
  { id: 'compost', key: '9', name: 'Compost', hint: 'Click a bed: +30 fertility, 15 coins' },
];

export const TOOL_IDS = TOOLS.map((t) => t.id);

export const TUNING = {
  startCoins: 60,
  startSeeds: { radish: 4, lettuce: 3, tomato: 2, pumpkin: 1, moonflower: 2 },
  startMoisture: 60,
  startFertility: 60,
  moisturePerDay: 22, // moisture a bed loses overnight
  dryThreshold: 15, // below this a bed does not grow
  wateredMoisture: 100,
  compostCost: 15,
  compostGain: 30,
  fertilityPerHarvest: 8, // fertility a bed loses when harvested
  weedChancePerDay: 0.12,
  aphidChancePerDay: 0.22, // chance one aphid appears somewhere
  growthPreferred: 1.5, // growth multiplier in a crop's favourite season
  growthOther: 0.8, // growth multiplier in other warm seasons
  growthWinter: 0.4, // growth multiplier in winter
  growthWeedy: 0.5, // growth multiplier on a weedy bed
  orderBonusMin: 8,
  orderBonusMax: 15,
  orderQtyMin: 2,
  orderQtyMax: 4,
  newGameSeed: 20261201,
};

export function seasonOfDay(day) {
  const index = Math.min(SEASON_COUNT - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function daysLeftInSeason(day) {
  return DAYS_PER_SEASON - dayInSeason(day);
}

/** Growth multiplier for a crop on a given season id. */
export function seasonFactor(cropId, seasonId) {
  if (seasonId === 'winter') return TUNING.growthWinter;
  return CROPS[cropId].season === seasonId ? TUNING.growthPreferred : TUNING.growthOther;
}

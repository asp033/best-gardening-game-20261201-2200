// Dewfall Garden — crops.js
// Everything that changes the garden: planting, watering, growth,
// weeds and aphids, harvest, compost, buying, selling and the day cycle.
// All randomness flows through the state's seeded stream.

import {
  CROPS, CROP_IDS, TUNING, seasonFactor, seasonOfDay,
} from './config.js';
import { isMature, makeOrder, nextRandom, stageOf } from './state.js';

/** Plant a seed of `cropId` in bed `index`. Returns true when planted. */
export function plantSeed(state, index, cropId) {
  const bed = state.beds[index];
  if (!bed || bed.crop) {
    state.message = bed && bed.crop ? 'That bed is already planted.' : 'No such bed.';
    return false;
  }
  if ((state.seeds[cropId] || 0) <= 0) {
    state.message = `No ${CROPS[cropId].name} seeds left — buy more first.`;
    return false;
  }
  state.seeds[cropId] -= 1;
  bed.crop = { type: cropId, progress: 0 };
  state.message = `Planted ${CROPS[cropId].name}. Keep it watered!`;
  return true;
}

/** Water a bed back to full moisture and start the droplet animation. */
export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  bed.moisture = TUNING.wateredMoisture;
  const now = state.animMs;
  state.droplets = state.droplets.filter((d) => now - d.born < d.life);
  for (let i = 0; i < 7; i++) {
    state.droplets.push({
      bed: index, x: -34 + i * 11, born: now, life: 700,
    });
  }
  state.message = `Watered bed ${index + 1} — moisture 100.`;
  return true;
}

/** Pick a mature crop into the harvest basket. Returns true when picked. */
export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed || !bed.crop) {
    state.message = 'Nothing to harvest here.';
    return false;
  }
  if (!isMature(bed)) {
    const stage = stageOf(bed.crop.progress);
    state.message = `${CROPS[bed.crop.type].name} is still ${['a seed', 'a sprout', 'growing'][stage]} — not ready yet.`;
    return false;
  }
  const type = bed.crop.type;
  state.harvest[type] += 1;
  state.totalHarvested += 1;
  bed.crop = null;
  bed.fertility = Math.max(0, bed.fertility - TUNING.fertilityPerHarvest);
  const now = state.animMs;
  for (let i = 0; i < 8; i++) {
    state.sparkles.push({
      bed: index, x: -40 + i * 11, y: -20 - (i % 3) * 12, born: now, life: 800,
    });
  }
  state.message = `Harvested a ${CROPS[type].name}! Sell it or fill an order.`;
  return true;
}

/** Pull the weeds from a bed, or shoo its aphids. Returns true when cleared. */
export function clearBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (bed.weed) {
    bed.weed = false;
    state.message = `Pulled the weeds from bed ${index + 1}. Growth is back to full speed.`;
    return true;
  }
  if (bed.aphid) {
    bed.aphid = false;
    state.message = `Shooed the aphids off bed ${index + 1}.`;
    return true;
  }
  state.message = 'Nothing to clear on this bed.';
  return false;
}

/** Spread compost on a bed: +30 fertility for 15 coins. */
export function compostBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (bed.fertility >= 100) {
    state.message = 'This bed is already at full fertility.';
    return false;
  }
  if (state.coins < TUNING.compostCost) {
    state.message = `Compost costs ${TUNING.compostCost} coins — not enough yet.`;
    return false;
  }
  state.coins -= TUNING.compostCost;
  bed.fertility = Math.min(100, bed.fertility + TUNING.compostGain);
  state.message = `Composted bed ${index + 1} — fertility ${bed.fertility}.`;
  return true;
}

/** Buy one seed of a crop. Returns true when bought. */
export function buySeed(state, cropId) {
  const price = CROPS[cropId].seedPrice;
  if (state.coins < price) {
    state.message = `A ${CROPS[cropId].name} seed costs ${price} coins — not enough yet.`;
    return false;
  }
  state.coins -= price;
  state.seeds[cropId] += 1;
  state.message = `Bought a ${CROPS[cropId].name} seed for ${price} coins.`;
  return true;
}

/** Sell the whole harvest basket. Returns the coins earned. */
export function sellAll(state) {
  let total = 0;
  for (const id of CROP_IDS) {
    total += state.harvest[id] * CROPS[id].sellPrice;
    state.harvest[id] = 0;
  }
  if (total <= 0) {
    state.message = 'The harvest basket is empty — nothing to sell.';
    return 0;
  }
  state.coins += total;
  state.totalEarned += total;
  state.totalSold += total;
  state.message = `Sold the harvest for ${total} coins!`;
  return total;
}

/** Deliver one market order when the basket holds enough. Returns true when delivered. */
export function deliverOrder(state, orderIndex) {
  const order = state.orders[orderIndex];
  if (!order) return false;
  if (state.harvest[order.crop] < order.qty) {
    state.message = `Need ${order.qty} ${CROPS[order.crop].name} — you have ${state.harvest[order.crop]}.`;
    return false;
  }
  const pay = order.qty * CROPS[order.crop].sellPrice + order.bonus;
  state.harvest[order.crop] -= order.qty;
  state.coins += pay;
  state.totalEarned += pay;
  state.totalSold += pay;
  state.orders[orderIndex] = makeOrder(state);
  state.message = `Order delivered! ${pay} coins (${order.bonus} bonus).`;
  return true;
}

/** Advance one day: crops grow, beds dry out, weeds and aphids may appear. */
export function endDay(state) {
  if (state.yearDone) return false;
  const season = seasonOfDay(state.day);
  for (const bed of state.beds) {
    bed.moisture = Math.max(0, bed.moisture - TUNING.moisturePerDay);
    if (bed.crop) {
      const crop = CROPS[bed.crop.type];
      const wet = bed.moisture >= TUNING.dryThreshold ? 1 : 0;
      const weed = bed.weed ? TUNING.growthWeedy : 1;
      const soil = 0.7 + (bed.fertility / 100) * 0.6;
      const rate = seasonFactor(bed.crop.type, season.id) * wet * weed * soil;
      bed.crop.progress = Math.min(1, bed.crop.progress + rate / crop.days);
    }
    if (!bed.weed && nextRandom(state) < TUNING.weedChancePerDay) bed.weed = true;
  }
  // At most one new aphid a day, on a bed with a growing crop.
  if (nextRandom(state) < TUNING.aphidChancePerDay) {
    const grown = state.beds.map((b, i) => (b.crop && !b.aphid ? i : -1)).filter((i) => i >= 0);
    if (grown.length > 0) {
      const pick = grown[Math.floor(nextRandom(state) * grown.length)];
      state.beds[pick].aphid = true;
    }
  }
  state.day += 1;
  if (state.day > 40) {
    state.yearDone = true;
    state.message = 'The year is complete! See your final harvest below.';
  } else {
    const next = seasonOfDay(state.day);
    state.orders = [makeOrder(state), makeOrder(state)];
    state.message = next.id !== season.id
      ? `A new season begins: ${next.name}! ${CROPS[Object.keys(CROPS).find((k) => CROPS[k].season === next.id)].name} grows best now.`
      : `Day ${state.day} — ${next.name}. The garden waits for you.`;
  }
  return true;
}

// Dewfall Garden — render.js
// Every pixel of the game: top bar with the season calendar, the 12 beds
// with crops at four growth stages, the seed and harvest inventories,
// the order board, the toolbelt, the watering-can cursor and the year-end
// summary. Drawing is pure: it reads the state and never mutates it.
// computeLayout() returns the same geometry the input handler hit-tests.

import {
  CANVAS_W, CANVAS_H, BED_COLS, BED_ROWS, CROPS, CROP_IDS, DAYS_PER_SEASON,
  SEASONS, STAGE_NAMES, TOOLS, TUNING, dayInSeason, daysLeftInSeason,
  seasonOfDay,
} from './config.js';
import { harvestValue, isMature, stageOf } from './state.js';

const INK = '#2e2a22';
const CREAM = '#fdf6e3';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#d9c9a3';
const SOIL = '#6b4a2f';
const SOIL_DARK = '#54371f';
const GRASS = '#8fbf6a';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 'normal', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** The screen geometry: bed rects, panel rects and every clickable button. */
export function computeLayout() {
  const beds = [];
  const gx = 24, gy = 84, bw = 212, bh = 140, gapx = 14, gapy = 14;
  for (let r = 0; r < BED_ROWS; r++) {
    for (let c = 0; c < BED_COLS; c++) {
      beds.push({ x: gx + c * (bw + gapx), y: gy + r * (bh + gapy), w: bw, h: bh });
    }
  }
  const buyButtons = CROP_IDS.map((id, i) => ({
    crop: id, x: 1180, y: 111 + i * 30, w: 58, h: 26,
  }));
  const toolSlots = TOOLS.map((t, i) => ({
    tool: t.id, x: 24 + i * 136, y: 556, w: 124, h: 76,
  }));
  return {
    beds,
    buyButtons,
    sellButton: { x: 948, y: 400, w: 288, h: 32 },
    endDayButton: { x: 1108, y: 12, w: 148, h: 40 },
    restartButton: { x: 540, y: 560, w: 200, h: 48 },
    deliverButtons: [0, 1].map((i) => ({ order: i, x: 1180, y: 462 + i * 28, w: 58, h: 26 })),
    toolSlots,
    seedRows: CROP_IDS.map((id, i) => ({ crop: id, x: 948, y: 130 + i * 30, w: 224, h: 30 })),
    harvestRows: CROP_IDS.map((id, i) => ({ crop: id, x: 948, y: 298 + i * 23, w: 288, h: 24 })),
    orderRows: [0, 1].map((i) => ({ order: i, x: 948, y: 480 + i * 28, w: 224, h: 28 })),
    garden: { x: gx, y: gy, w: 4 * bw + 3 * gapx, h: 3 * bh + 2 * gapy },
  };
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant at its stage, centred at (cx, baseY). Sway is a tiny idle motion. */
function drawCrop(ctx, crop, cx, baseY, sway) {
  const def = CROPS[crop.type];
  const stage = stageOf(crop.progress);
  // No canvas transform here: the sway is added to the centre x, so no
  // save/restore can ever leak and drift the drawing from frame to frame.
  const x = cx + sway;
  if (stage === 0) {
    // Seeds: three dots pressed into the soil.
    ctx.fillStyle = '#e8d9b0';
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.arc(x + dx, baseY - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves on a short stem.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x, baseY - 16);
    ctx.stroke();
    drawLeaf(ctx, x, baseY - 14, 16, -0.7, def.leaf);
    drawLeaf(ctx, x, baseY - 14, 16, 0.7, def.leaf);
    return;
  }
  // Stages 2 and 3 share a stem; mature adds the fruit.
  const tall = stage === 2 ? 34 : 44;
  ctx.strokeStyle = def.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + 4, baseY - tall * 0.6, x, baseY - tall);
  ctx.stroke();
  drawLeaf(ctx, x, baseY - tall * 0.55, 22, -0.8, def.leaf);
  drawLeaf(ctx, x, baseY - tall * 0.45, 22, 0.8, def.leaf);
  if (stage === 2) {
    drawLeaf(ctx, x, baseY - tall * 0.85, 18, -0.5, def.leaf);
    drawLeaf(ctx, x, baseY - tall * 0.85, 18, 0.5, def.leaf);
    return;
  }
  // Mature fruit, drawn differently per crop so each is recognisable.
  if (crop.type === 'radish') {
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(x, baseY - 10, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7f7f7';
    ctx.beginPath();
    ctx.arc(x, baseY - 2, 6, 0, Math.PI);
    ctx.fill();
    drawLeaf(ctx, x, baseY - 22, 20, -0.6, def.leaf);
    drawLeaf(ctx, x, baseY - 22, 20, 0.6, def.leaf);
  } else if (crop.type === 'lettuce') {
    ctx.fillStyle = def.fruit;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - 10 + i * 10, baseY - 12 - (i === 1 ? 6 : 0), 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5da338';
    ctx.beginPath();
    ctx.arc(x, baseY - 16, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.type === 'tomato') {
    for (const [dx, dy] of [[-14, -22], [12, -30], [2, -14]]) {
      ctx.fillStyle = def.fruit;
      ctx.beginPath();
      ctx.arc(x + dx, baseY + dy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a1f16';
      ctx.beginPath();
      ctx.arc(x + dx, baseY + dy - 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.type === 'pumpkin') {
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.ellipse(x, baseY - 16, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, baseY - 31);
      ctx.quadraticCurveTo(x + dx * 1.4, baseY - 16, x + dx, baseY - 1);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3a7d2c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 32);
    ctx.quadraticCurveTo(x + 2, baseY - 40, x + 8, baseY - 40);
    ctx.stroke();
  } else {
    // Moonflower: five violet petals with a glowing heart.
    ctx.save();
    ctx.translate(x, baseY - 34);
    ctx.fillStyle = def.fruit;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -11, 6, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body, spout, handle and rose, in one flat colour set.
  ctx.fillStyle = '#3f8fbf';
  roundRect(ctx, -16, -10, 30, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#2f6f96';
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(30, -14);
  ctx.lineTo(34, -8);
  ctx.lineTo(15, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6f96';
  ctx.beginPath();
  ctx.arc(33, -12, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f6f96';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-6, -12, 9, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7fc4e8';
  roundRect(ctx, -12, -6, 10, 5, 2);
  ctx.fill();
  ctx.restore();
}

function drawBasket(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#b07a3f';
  ctx.beginPath();
  ctx.moveTo(-18, -4);
  ctx.lineTo(18, -4);
  ctx.lineTo(13, 14);
  ctx.lineTo(-13, 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a5a28';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 8 - 2, -4);
    ctx.lineTo(i * 8 - 1, 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#e05252';
  ctx.beginPath();
  ctx.arc(-8, -8, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f08a1d';
  ctx.beginPath();
  ctx.arc(4, -9, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fd14f';
  ctx.beginPath();
  ctx.arc(12, -7, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTrowel(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#8a5a28';
  roundRect(ctx, -4, 8, 8, 16, 3);
  ctx.fill();
  ctx.fillStyle = '#b9c4cc';
  ctx.beginPath();
  ctx.moveTo(-7, 10);
  ctx.quadraticCurveTo(-9, -12, 0, -18);
  ctx.quadraticCurveTo(9, -12, 7, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSeedPacket(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.12);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#fdf6e3';
  roundRect(ctx, -12, -16, 24, 32, 3);
  ctx.fill();
  ctx.strokeStyle = '#c9b98a';
  ctx.lineWidth = 1.5;
  roundRect(ctx, -12, -16, 24, 32, 3);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, -4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a7a52';
  ctx.fillRect(-7, 7, 14, 2);
  ctx.fillRect(-7, 11, 10, 2);
  ctx.restore();
}

function drawCompost(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5d4326';
  ctx.beginPath();
  ctx.moveTo(-14, -2);
  ctx.lineTo(14, -2);
  ctx.lineTo(10, 14);
  ctx.lineTo(-10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7bc043';
  drawLeaf(ctx, -5, -4, 12, -0.5, '#7bc043');
  drawLeaf(ctx, 4, -6, 12, 0.6, '#8fd14f');
  ctx.fillStyle = '#e8d9b0';
  ctx.beginPath();
  ctx.arc(-8, -2, 2, 0, Math.PI * 2);
  ctx.arc(8, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The tool's picture inside a toolbelt slot or beside the cursor. */
export function drawToolIcon(ctx, toolId, x, y, scale = 1) {
  if (toolId === 'water') drawWateringCan(ctx, x, y, scale, -0.15);
  else if (toolId === 'harvest') drawBasket(ctx, x, y, scale);
  else if (toolId === 'trowel') drawTrowel(ctx, x, y, scale);
  else if (toolId === 'compost') drawCompost(ctx, x, y, scale);
  else drawSeedPacket(ctx, x, y, scale, CROPS[toolId].fruit);
}

function drawBed(ctx, bed, rect, index, state, layout) {
  const { x, y, w, h } = rect;
  const hovered = state.cursorBed === index;
  const mouseOver = state.mouse.inside
    && state.mouse.x >= x && state.mouse.x < x + w
    && state.mouse.y >= y && state.mouse.y < y + h;
  // Soil.
  ctx.fillStyle = hovered || mouseOver ? '#7d5738' : SOIL;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = SOIL_DARK;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 12, y + (h * i) / 4);
    ctx.lineTo(x + w - 12, y + (h * i) / 4);
    ctx.stroke();
  }
  // Bed number and crop label.
  text(ctx, `#${index + 1}`, x + 10, y + 18, 12, '#d9c9a3', 'bold');
  if (bed.crop) {
    const def = CROPS[bed.crop.type];
    const stage = stageOf(bed.crop.progress);
    // A mature bed's READY tag sits at the top centre, so its label drops
    // a line to keep the crop name readable.
    const labelY = isMature(bed) ? y + 54 : y + 36;
    text(ctx, `${def.name} · ${STAGE_NAMES[stage]}`, x + 10, labelY, 12, '#f3e5c0', 'bold');
    const sway = Math.sin(state.animMs / 700 + index * 1.3) * 1.5;
    drawCrop(ctx, bed.crop, x + w / 2, y + h - 34, sway);
    if (isMature(bed)) {
      // A ready crop gets a gentle golden halo and a "READY" tag at the top.
      ctx.strokeStyle = 'rgba(242,183,5,0.9)';
      ctx.lineWidth = 3;
      roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 9);
      ctx.stroke();
      ctx.fillStyle = '#f2b705';
      roundRect(ctx, x + w / 2 - 30, y + 24, 60, 16, 8);
      ctx.fill();
      text(ctx, 'READY', x + w / 2, y + 36, 11, '#2e2a22', 'bold', 'center');
    }
  } else {
    text(ctx, 'Empty bed', x + w / 2, y + h / 2 - 6, 14, '#cbb98f', 'normal', 'center');
    text(ctx, 'plant a seed', x + w / 2, y + h / 2 + 12, 12, '#a98f66', 'normal', 'center');
  }
  // Weeds: dark tufts in the corners.
  if (bed.weed) {
    ctx.strokeStyle = '#2f5d23';
    ctx.lineWidth = 3;
    for (const [wx, wy] of [[x + 22, y + h - 30], [x + w - 24, y + h - 26]]) {
      for (const a of [-0.5, 0, 0.5]) {
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + Math.sin(a) * 10, wy - 14);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#ffd34d';
    roundRect(ctx, x + w - 52, y + 26, 42, 16, 8);
    ctx.fill();
    text(ctx, 'WEEDS', x + w - 31, y + 38, 10, '#2e2a22', 'bold', 'center');
  }
  // Aphids: tiny dots and a warning bubble.
  if (bed.aphid) {
    ctx.fillStyle = '#1c1c1c';
    for (const [dx, dy] of [[-30, -30], [-18, -38], [-8, -28]]) {
      ctx.beginPath();
      ctx.arc(x + w / 2 + dx, y + h / 2 + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d9382b';
    ctx.beginPath();
    ctx.arc(x + w - 24, y + 30, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', x + w - 24, y + 34, 14, '#ffffff', 'bold', 'center');
  }
  // Moisture bar along the bottom.
  const barY = y + h - 26;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, x + 10, barY, w - 20, 8, 4);
  ctx.fill();
  ctx.fillStyle = bed.moisture < TUNING.dryThreshold ? '#e07b39' : '#4aa3df';
  roundRect(ctx, x + 10, barY, (w - 20) * (bed.moisture / 100), 8, 4);
  ctx.fill();
  text(ctx, `Water ${bed.moisture}`, x + 10, barY + 20, 11, '#cfe6f5', 'normal');
  text(ctx, `Soil ${bed.fertility}`, x + w - 10, barY + 20, 11, '#e8d9b0', 'normal', 'right');
  // Keyboard cursor ring.
  if (hovered) {
    ctx.strokeStyle = '#fdf6e3';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 12);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#3a5f2f';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 60, CANVAS_W, 4);
  text(ctx, 'Dewfall Garden', 24, 40, 26, CREAM, 'bold');
  // Coins.
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.arc(268, 32, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8890a';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'c', 268, 37, 14, '#7a5c00', 'bold', 'center');
  text(ctx, `${state.coins} coins`, 286, 39, 18, CREAM, 'bold');
  // Season calendar: season, day in season, days left, year progress.
  const season = seasonOfDay(state.day);
  const dayNo = dayInSeason(state.day);
  const left = daysLeftInSeason(state.day);
  const calX = 470;
  text(ctx, `${season.name}  ·  Day ${state.day} of 40`, calX, 30, 18, CREAM, 'bold');
  text(ctx, `Day ${dayNo} of ${DAYS_PER_SEASON}  ·  ${left} day${left === 1 ? '' : 's'} left in ${season.name}`, calX, 50, 13, '#d8e8c8');
  // Year progress: four season segments with a marker for today.
  const barX = 780, barY = 22, barW = 200, barH = 12;
  SEASONS.forEach((s, i) => {
    ctx.fillStyle = s.color;
    ctx.fillRect(barX + (barW * i) / 4, barY, barW / 4, barH);
  });
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);
  const markX = barX + (barW * (state.day - 1)) / 40;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(markX, barY - 4);
  ctx.lineTo(markX - 5, barY - 11);
  ctx.lineTo(markX + 5, barY - 11);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'Year', barX + barW / 2, 52, 12, '#d8e8c8', 'normal', 'center');
  // End Day button.
  const b = computeLayout().endDayButton;
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#b8890a';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.stroke();
  text(ctx, 'End Day  (Space)', b.x + b.w / 2, b.y + 26, 15, '#2e2a22', 'bold', 'center');
}

function drawRightPanel(ctx, state, layout) {
  const x = 928, y = 84, w = 328, h = 452;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  // Seed inventory.
  text(ctx, 'Seed Inventory', x + 20, y + 28, 16, INK, 'bold');
  CROP_IDS.forEach((id, i) => {
    const rowY = y + 46 + i * 30;
    const def = CROPS[id];
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(x + 30, rowY - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, x + 44, rowY, 14, INK);
    text(ctx, `${def.seedPrice}c`, x + 150, rowY, 13, '#8a7a52');
    text(ctx, `x ${state.seeds[id]}`, x + 196, rowY, 14, INK, 'bold');
    const buy = layout.buyButtons[i];
    ctx.fillStyle = state.coins >= def.seedPrice ? '#7bc043' : '#c9c2ae';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    text(ctx, 'Buy', buy.x + buy.w / 2, buy.y + 18, 13, '#ffffff', 'bold', 'center');
  });
  // Harvest inventory.
  const hy = y + 190;
  text(ctx, 'Harvest Basket', x + 20, hy, 16, INK, 'bold');
  CROP_IDS.forEach((id, i) => {
    const rowY = hy + 24 + i * 23;
    const def = CROPS[id];
    ctx.fillStyle = def.fruit;
    ctx.beginPath();
    ctx.arc(x + 30, rowY - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, x + 44, rowY, 13, INK);
    text(ctx, `x ${state.harvest[id]}`, x + 150, rowY, 13, INK, 'bold');
    text(ctx, `${state.harvest[id] * def.sellPrice}c`, x + 220, rowY, 13, '#8a7a52');
  });
  const sell = layout.sellButton;
  const value = harvestValue(state, CROPS);
  ctx.fillStyle = value > 0 ? '#e07b39' : '#c9c2ae';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  text(ctx, `Sell All  (+${value} coins)`, sell.x + sell.w / 2, sell.y + 21, 15, '#ffffff', 'bold', 'center');
  // Order board.
  const oy = y + 372;
  text(ctx, 'Market Orders', x + 20, oy, 16, INK, 'bold');
  state.orders.forEach((order, i) => {
    const rowY = oy + 24 + i * 28;
    const def = CROPS[order.crop];
    text(ctx, `${order.qty}x ${def.name}`, x + 20, rowY, 14, INK, 'bold');
    text(ctx, `+${order.qty * def.sellPrice + order.bonus}c`, x + 150, rowY, 13, '#8a7a52');
    const d = layout.deliverButtons[i];
    const can = state.harvest[order.crop] >= order.qty;
    ctx.fillStyle = can ? '#3f8fbf' : '#c9c2ae';
    roundRect(ctx, d.x, d.y, d.w, d.h, 6);
    ctx.fill();
    text(ctx, 'Send', d.x + d.w / 2, d.y + 18, 12, '#ffffff', 'bold', 'center');
  });
}

function drawToolbelt(ctx, state, layout) {
  text(ctx, 'Tools  —  keys 1–9, click a bed to use the selected tool', 24, 550, 13, '#6b6252');
  layout.toolSlots.forEach((slot, i) => {
    const tool = TOOLS[i];
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : PANEL;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2b705' : PANEL_EDGE;
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.stroke();
    drawToolIcon(ctx, tool.id, slot.x + slot.w / 2, slot.y + 28, 0.9);
    text(ctx, tool.name, slot.x + slot.w / 2, slot.y + 58, 12, INK, 'bold', 'center');
    text(ctx, `[${tool.key}]`, slot.x + 10, slot.y + 18, 11, '#8a7a52', 'bold');
    if (CROP_IDS.includes(tool.id)) {
      text(ctx, `x${state.seeds[tool.id]}`, slot.x + slot.w - 10, slot.y + 18, 12, INK, 'bold', 'right');
    }
  });
  // Message line.
  text(ctx, state.message, 24, 668, 15, INK);
  text(ctx, 'Arrows / WASD move the bed cursor · Enter uses the tool · Space ends the day · R restarts', 24, 692, 12, '#8a7a52');
}

function drawCursor(ctx, state) {
  if (!state.mouse.inside) return;
  const { x, y } = state.mouse;
  ctx.save();
  ctx.globalAlpha = 0.95;
  // A small hand-held tool follows the mouse: the watering can in hand.
  drawToolIcon(ctx, state.selectedTool, x + 16, y + 14, 1.1);
  ctx.restore();
  // Falling droplets while a bed was just watered: they start near the
  // top of the bed and fall onto the soil as they age.
  const now = state.animMs;
  const layout = computeLayout();
  for (const d of state.droplets) {
    const age = now - d.born;
    if (age < 0 || age > d.life) continue;
    const rect = layout.beds[d.bed];
    if (!rect) continue;
    const fall = (age / d.life) * 56;
    ctx.fillStyle = 'rgba(74,163,223,0.9)';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w / 2 + d.x, rect.y + 18 + fall, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of state.sparkles) {
    const age = now - s.born;
    if (age < 0 || age > s.life) continue;
    const rect = layout.beds[s.bed];
    if (!rect) continue;
    const rise = (age / s.life) * 26;
    ctx.fillStyle = `rgba(242,183,5,${1 - age / s.life})`;
    ctx.beginPath();
    ctx.arc(rect.x + rect.w / 2 + s.x, rect.y + 60 + s.y - rise, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawYearEnd(ctx, state) {
  ctx.fillStyle = 'rgba(20,20,16,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PANEL;
  roundRect(ctx, 340, 110, 600, 500, 16);
  ctx.fill();
  ctx.strokeStyle = '#f2b705';
  ctx.lineWidth = 4;
  roundRect(ctx, 340, 110, 600, 500, 16);
  ctx.stroke();
  text(ctx, 'The Year is Complete!', 640, 170, 32, INK, 'bold', 'center');
  text(ctx, 'Forty days of sun, rain and hard work.', 640, 200, 15, '#6b6252', 'normal', 'center');
  const rows = [
    ['Final coins', `${state.coins}`],
    ['Crops harvested', `${state.totalHarvested}`],
    ['Coins earned all year', `${state.totalEarned}`],
    ['Best season', seasonOfDay(Math.min(40, state.day)).name],
  ];
  rows.forEach(([label, value], i) => {
    const ry = 260 + i * 44;
    text(ctx, label, 420, ry, 18, INK);
    text(ctx, value, 860, ry, 18, INK, 'bold', 'right');
  });
  const grade = state.coins >= 400 ? 'Master Gardener'
    : state.coins >= 200 ? 'Fine Gardener'
      : state.coins >= 100 ? 'Growing Gardener' : 'Sprouting Gardener';
  text(ctx, `Title earned: ${grade}`, 640, 460, 20, '#3a5f2f', 'bold', 'center');
  const b = computeLayout().restartButton;
  ctx.fillStyle = '#7bc043';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  text(ctx, 'Play Again  (R)', b.x + b.w / 2, b.y + 31, 17, '#ffffff', 'bold', 'center');
  text(ctx, 'Press R or click the button to start a new year.', 640, 640 - 8, 13, '#6b6252', 'normal', 'center');
}

/** Draw the whole game for this state. */
export function drawGame(ctx, state) {
  // Start every frame from an identity transform: no drawing step may
  // carry a translate from a previous frame into this one.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const season = seasonOfDay(Math.min(40, state.day));
  // Sky and grass backdrop.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 64, CANVAS_W, CANVAS_H - 64);
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 64, CANVAS_W, CANVAS_H - 64);
  // Soft sun in the corner.
  ctx.fillStyle = 'rgba(255,236,160,0.9)';
  ctx.beginPath();
  ctx.arc(1210, 130, 30, 0, Math.PI * 2);
  ctx.fill();
  const layout = computeLayout();
  layout.beds.forEach((rect, i) => drawBed(ctx, state.beds[i], rect, i, state, layout));
  drawTopBar(ctx, state);
  drawRightPanel(ctx, state, layout);
  drawToolbelt(ctx, state, layout);
  drawCursor(ctx, state);
  if (state.yearDone) drawYearEnd(ctx, state);
}

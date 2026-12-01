# Dewfall Garden

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/asp033/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/asp033/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original 2D gardening game, built for the make.fun best-gardening-game bounty.
Grow a garden through a 40-day year of four seasons: plant seeds, keep the beds
watered, pull weeds, shoo aphids, harvest at the right moment, and sell your
crop — or fill market orders for bonus coins.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step.

- **Tools (keys 1–9, or click the toolbelt):** watering can, five seed packets,
  harvest basket, trowel, compost.
- **Click a bed** to use the selected tool on it. Click a seed row's **Buy**
  to buy more seeds, **Sell All** to sell the harvest basket, **Send** to
  deliver a market order.
- **Arrows / WASD** move the bed cursor, **Enter** uses the tool,
  **Space** ends the day, **R** starts a new year after the year ends.

## The garden

- **12 beds** in a 4×3 grid, each with its own moisture (0–100) and soil
  fertility. Dry beds do not grow; compost restores fertility.
- **5 crops** on different schedules: radish (2 days), lettuce (3),
  moonflower (4, loves autumn), tomato (5), pumpkin (7, the big earner).
  Each grows through four visible stages: seed, sprout, growing, mature.
- **4 seasons × 10 days = 40-day year.** Crops grow fastest in their
  favourite season and slowest in winter; the calendar in the top bar shows
  the season, the day, the days left, and the year's progress.
- **Weeds** halve a bed's growth until pulled; **aphids** visit at random —
  shoo them with the trowel. Both use a seeded random stream, so a fresh
  game plays the same every time.
- **Market orders** pay the sale price plus a bonus for delivering a set
  number of one crop.

## Files

- `game/index.html`, `game/style.css` — the page.
- `game/src/config.js` — crops, seasons, tools, tuning.
- `game/src/state.js` — garden state and the seeded random stream.
- `game/src/crops.js` — planting, watering, growth, weeds, harvest, trade.
- `game/src/render.js` — all canvas drawing and the click layout.
- `game/src/input.js` — mouse and keyboard.
- `game/src/shots.js` — deterministic staged gardens for the screenshots.
- `game/src/main.js` — the game loop and the `?shot=` staging.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` (deterministic, Node 22 stdlib).
- `screenshots/` — four real renders of the game in a browser.
- `shots.json` — the `?shot=` URL for each screenshot.

## License

MIT — see `LICENSE`.

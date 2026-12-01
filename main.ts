// Dewfall Garden — main.ts
// Hands the entry in: copies game/ and screenshots/ from beside this file
// into the output directory and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts.
//
// Deterministic: two runs write identical bytes. The output directory
// itself is never deleted or recreated — only its contents are cleared —
// and nothing is written outside it. Node 22 standard library only.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/** Remove every entry inside `dir`, leaving `dir` itself in place. */
function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
}

function main(): void {
  clearContents(OUT);
  const gameSrc = join(ROOT, 'game');
  const shotsSrc = join(ROOT, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/: no such directory beside main.ts');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/: no such directory beside main.ts');
  const indexHtml = join(gameSrc, 'index.html');
  if (!existsSync(indexHtml)) throw new Error('game/index.html: no such file');
  cpSync(gameSrc, join(OUT, 'game'), { recursive: true });
  cpSync(shotsSrc, join(OUT, 'screenshots'), { recursive: true });
  const dossier = buildDossier(OUT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  const gameFiles = countFiles(join(OUT, 'game'));
  const shotFiles = countFiles(join(OUT, 'screenshots'));
  console.log(`Dewfall Garden handed in: ${OUT}`);
  console.log(`  game/: ${gameFiles} files, screenshots/: ${shotFiles} files, dossier.json ${dossier.length} bytes`);
}

main();

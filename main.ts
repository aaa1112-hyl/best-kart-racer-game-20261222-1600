// Lantern Bay Grand Prix — hand-in program.
//
// Copies the static game and its screenshots into the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it) and writes
// dossier.json with the kit library, exactly as the competition contract
// requires. Node 22 standard library only; deterministic output bytes.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function handInDirectory(name: string): void {
  const destination = join(outputDir, name);
  // Start from a clean copy so repeated runs write identical bytes even
  // if a previous run left stale files behind.
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(repoRoot, name), destination, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
handInDirectory('game');
handInDirectory('screenshots');

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log('Lantern Bay Grand Prix handed in to ' + outputDir);

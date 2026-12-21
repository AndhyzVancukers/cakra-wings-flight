// Cakra Wings hand-in program (Node 22, standard library only).
// Copies the static game and its screenshots to the output directory and
// writes dossier.json with the vendored make.fun dossier builder, so the
// judge reads exactly the files this repository ships.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

for (const required of ['game/index.html', 'game/src/main.js', 'screenshots']) {
  if (!existsSync(join(here, required))) {
    throw new Error(`Cakra Wings entry is missing ${required}`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log('Cakra Wings dossier written:', dossier.length, 'bytes');

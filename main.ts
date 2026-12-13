// Kartu Takdir — the entry program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library,
// no network request). Rara the card dancer climbs a three-floor temple
// tower, fighting turn-based card battles against guardians whose
// intents are shown before they act, on her way to the Raja Arca.
// This program hands the game in: it copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json, the
// summary the judge reads, with the vendored make.fun library.
//
// Serve it locally with any static server over game/, then open it in a
// browser. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so the dossier written here is byte for byte
// the one the gate rebuilds from the same game/ and screenshots/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Kartu Takdir: dossier.json written (${dossier.length.toLocaleString('en-US')} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from you, so a local run is where a
  // refusal is read before submitting; name it plainly and fail.
  console.error(`Kartu Takdir: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

// Lantern Tide hand-in program (Node 22, standard library only).
// The game is the static site under game/; this program copies game/ and
// screenshots/ beside it into /output (MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the kit's vendored buildDossier, which
// is the summary the judge reads. Both grader runs must write identical bytes,
// so nothing here depends on time, randomness or the network.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Preflight the two things a maker most often gets wrong — a missing page and
// screenshots outside the gate's count/size — so a local run names them plainly
// instead of leaving the refusal to the grader.
function preflight(): string[] {
  const problems: string[] = [];
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing');
  else if (statSync(index).size > 1024 * 1024) problems.push('game/index.html is over 1 MiB');
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n) && !n.startsWith('.'))
    : [];
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} images, the gate wants 3 or 4`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
  }
  return problems;
}

function handIn(): void {
  const problems = preflight();
  if (problems.length) {
    for (const p of problems) console.error('preflight:', p);
    process.exitCode = 1;
    return;
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
}

try {
  handIn();
  console.log('Lantern Tide: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('dossier refused:', err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

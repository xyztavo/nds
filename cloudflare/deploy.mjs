#!/usr/bin/env node
// Publica o NDS Web no Cloudflare Workers em https://nds.lunai.monster/.
// Uso: node cloudflare/deploy.mjs
//
// IMPORTANTE: o staging NUNCA inclui base-roms/, .cache/ nem as ROMs comerciais
// geradas localmente pelo build-roms.mjs. Vão apenas o site, os assets e os
// três jogos de homebrew livre (Delve, Blimp Chicken DS e Monty Hall DS).
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const root = resolve(here, '..');
const out = join(tmpdir(), 'nds-web-cf-build');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'public'), { recursive: true });

const publicDir = join(out, 'public');
for (const file of ['index.html', 'styles.css', 'catalog-data.js', 'app.js', 'THIRD-PARTY.md']) {
  cpSync(join(root, file), join(publicDir, file));
}
for (const dir of ['assets', 'data']) {
  cpSync(join(root, dir), join(publicDir, dir), { recursive: true });
}

// Apenas os arquivos de homebrew livre + licenças.
const publicGamesDir = join(publicDir, 'games');
mkdirSync(publicGamesDir, { recursive: true });
const homebrewFiles = [
  'delve.nds',
  'blimp-chicken.nds',
  'monty-hall-ds.nds',
  'Delve-LICENSE.txt',
  'Delve-LICENSES.md',
  'BlimpChicken-LICENSE.txt',
  'MontyHallDS-LICENSE.txt',
];
for (const file of homebrewFiles) {
  const source = join(root, 'games', file);
  if (!existsSync(source)) throw new Error(`Arquivo obrigatório ausente: games/${file}`);
  cpSync(source, join(publicGamesDir, file));
}
// Manifest sempre vazio no site público (as ROMs de Pokémon ficam só na máquina local).
writeFileSync(
  join(publicGamesDir, 'local-manifest.json'),
  JSON.stringify({ generatedAt: null, roms: {} }, null, 2) + '\n'
);

cpSync(join(here, 'worker.mjs'), join(out, 'worker.mjs'));
writeFileSync(
  join(out, 'wrangler.jsonc'),
  `{
  "name": "nds-web",
  "main": "worker.mjs",
  "compatibility_date": "2026-12-22",
  "workers_dev": true,
  "assets": {
    "directory": "./public",
    "binding": "ASSETS",
    "run_worker_first": true
  },
  "observability": { "enabled": true },
  "routes": [
    { "pattern": "nds.lunai.monster", "custom_domain": true }
  ]
}
`
);

console.log(`Staged Cloudflare build at ${out}`);
const result = spawnSync('npx', ['--yes', 'wrangler@latest', 'deploy'], {
  cwd: out,
  stdio: 'inherit',
  env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
});
process.exit(result.status ?? 1);

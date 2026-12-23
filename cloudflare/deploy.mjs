#!/usr/bin/env node
// Publica o NDS Web no Cloudflare Workers em https://nds.lunai.monster/.
// Uso: node cloudflare/deploy.mjs
//
// Inclui todos os arquivos de games/ (homebrew livre e ROMs geradas pelo
// build-roms.mjs). base-roms/ e .cache/ continuam fora do deploy.
// Arquivos maiores que o limite de asset do Worker (25 MiB) são divididos em
// partes e remontados pelo worker.mjs na hora de servir a ROM.
import { spawnSync } from 'node:child_process';
import {
  closeSync,
  cpSync,
  existsSync,
  mkdirSync,
  openSync,
  readSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = resolve(fileURLToPath(new URL('.', import.meta.url)));
const root = resolve(here, '..');
const out = join(tmpdir(), 'nds-web-cf-build');
const MAX_ASSET_SIZE = 24 * 1024 * 1024; // 24 MiB (< limite de 25 MiB)

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'public'), { recursive: true });

const publicDir = join(out, 'public');
for (const file of ['index.html', 'styles.css', 'catalog-data.js', 'app.js', 'THIRD-PARTY.md']) {
  cpSync(join(root, file), join(publicDir, file));
}
for (const dir of ['assets', 'data']) {
  cpSync(join(root, dir), join(publicDir, dir), { recursive: true });
}

// Todos os arquivos de games/ (homebrew livre, licenças e ROMs geradas).
const publicGamesDir = join(publicDir, 'games');
mkdirSync(publicGamesDir, { recursive: true });
const sourceGamesDir = join(root, 'games');
for (const entry of readdirSync(sourceGamesDir, { withFileTypes: true })) {
  if (!entry.isFile() || entry.name.endsWith('.part')) continue;
  const source = join(sourceGamesDir, entry.name);
  const size = statSync(source).size;
  if (size <= MAX_ASSET_SIZE) {
    cpSync(source, join(publicGamesDir, entry.name));
    continue;
  }

  // Divide em partes menores que o limite de assets do Workers.
  console.log(`Dividindo games/${entry.name} (${size} bytes) em partes de até 24 MiB…`);
  const parts = [];
  const buffer = Buffer.allocUnsafe(MAX_ASSET_SIZE);
  const fd = openSync(source, 'r');
  try {
    let offset = 0;
    let index = 0;
    while (offset < size) {
      const bytesRead = readSync(fd, buffer, 0, MAX_ASSET_SIZE, offset);
      if (bytesRead <= 0) break;
      const partName = `${entry.name}.part-${String(index).padStart(3, '0')}`;
      const partPath = join(publicGamesDir, partName);
      const outFd = openSync(partPath, 'w');
      try {
        writeSync(outFd, buffer, 0, bytesRead);
      } finally {
        closeSync(outFd);
      }
      parts.push(`games/${partName}`);
      offset += bytesRead;
      index += 1;
    }
  } finally {
    closeSync(fd);
  }

  writeFileSync(
    join(publicGamesDir, `${entry.name}.parts.json`),
    JSON.stringify({ size, partSize: MAX_ASSET_SIZE, parts }, null, 2) + '\n'
  );
}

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

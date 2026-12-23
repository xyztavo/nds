#!/usr/bin/env node
// Gera ROMs jogáveis a partir das SUAS ROMs base originais + os patches públicos
// do Hey!Pikachu. Nada é baixado de ROMs comerciais: o script só aplica patches
// aos arquivos .nds que você fornecer.
//
// Uso:
//   node build-roms.mjs                 # lê todos os .nds em base-roms/
//   node build-roms.mjs arquivo1.nds ...  # lê arquivos/pastas informados
//   node build-roms.mjs --force          # reconstrói mesmo se já existir
//
// Saída: games/<id-do-jogo>[--<edicao>].nds + games/local-manifest.json
// O site detecta o manifest e mostra "Jogar agora" para as ROMs geradas.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { applyBps, applyIps, applyUps } from './tools/patch-format.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const FORCE = process.argv.includes('--force');
const rawArgs = process.argv.slice(2).filter((arg) => arg !== '--force');

// Carrega o mesmo catálogo usado pelo site.
globalThis.window = globalThis;
await import(pathToFileURL(path.join(ROOT, 'catalog-data.js')).href + `?t=${Date.now()}`);
const CATALOG = globalThis.NDS_CATALOG;
const GAMES = CATALOG.games.filter((game) => game.type === 'hack');

const CACHE_DIR = path.join(ROOT, '.cache', 'patches');
const GAMES_DIR = path.join(ROOT, 'games');
const MANIFEST_PATH = path.join(GAMES_DIR, 'local-manifest.json');

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb >= 100 ? mb.toFixed(0) : mb.toFixed(1).replace('.', ',')} MB`;
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('error', reject);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function collectBaseFiles(inputs) {
  const entries = inputs.length ? inputs : [path.join(ROOT, 'base-roms')];
  const files = [];
  const walk = (entry) => {
    if (!fs.existsSync(entry)) return;
    const stat = fs.statSync(entry);
    if (stat.isFile()) {
      if (/\.nds$/i.test(entry)) files.push(path.resolve(entry));
    } else if (stat.isDirectory()) {
      for (const name of fs.readdirSync(entry)) {
        if (name.startsWith('.')) continue;
        walk(path.join(entry, name));
      }
    }
  };
  entries.forEach(walk);
  return [...new Set(files)];
}

function patchExtension(edition) {
  const match = /\.([a-z0-9]+)$/i.exec(edition.patchPath);
  return match ? match[1].toLowerCase() : 'patch';
}

function patchUrl(edition) {
  return (
    CATALOG.patchesBase +
    edition.patchPath
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/')
  );
}

function findXdelta() {
  const bundled = path.join(ROOT, 'tools', process.platform === 'win32' ? 'xdelta3.exe' : 'xdelta3');
  if (fs.existsSync(bundled)) return bundled;
  const probe = spawnSync('xdelta3', ['-V'], { encoding: 'utf8' });
  if (probe.status === 0) return 'xdelta3';
  return null;
}

async function downloadPatch(edition) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const ext = patchExtension(edition);
  const cached = path.join(CACHE_DIR, `${edition.patchSha256.toLowerCase()}.${ext}`);
  if (fs.existsSync(cached)) {
    const hash = await sha256File(cached);
    if (hash === edition.patchSha256.toLowerCase()) return cached;
    console.warn(`  cache corrompido, baixando de novo: ${path.basename(cached)}`);
    fs.rmSync(cached, { force: true });
  }

  const url = patchUrl(edition);
  console.log(`  baixando patch (${formatBytes(edition.patchSize)}): ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} ao baixar o patch`);

  const tmp = `${cached}.part`;
  if (!response.body) {
    fs.writeFileSync(tmp, new Uint8Array(await response.arrayBuffer()));
  } else {
    await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(tmp));
  }

  const actual = await sha256File(tmp);
  if (actual !== edition.patchSha256.toLowerCase()) {
    fs.rmSync(tmp, { force: true });
    throw new Error('SHA-256 do patch baixado não confere.');
  }
  fs.renameSync(tmp, cached);
  return cached;
}

function outputPathFor(game, edition) {
  const suffix = game.editions.length > 1 ? `--${edition.id}` : '';
  return path.join(GAMES_DIR, `${game.id}${suffix}.nds`);
}

async function applyPatch(edition, basePath, patchPath, outPath, xdeltaBin) {
  const tmpOut = `${outPath}.part`;
  fs.rmSync(tmpOut, { force: true });

  const format = edition.patchFormat.toLowerCase();
  if (format === 'xdelta') {
    if (!xdeltaBin) {
      throw new Error(
        'Binário xdelta3 não encontrado. Use o tools/xdelta3 incluído (Linux x64) ou instale o xdelta3 no PATH.'
      );
    }
    console.log('  aplicando patch XDelta…');
    const result = spawnSync(xdeltaBin, ['-d', '-f', '-s', basePath, patchPath, tmpOut], {
      stdio: ['ignore', 'ignore', 'pipe'],
      encoding: 'utf8',
    });
    if (result.status !== 0) {
      const detail = (result.stderr || result.stdout || '').trim().split('\n').slice(-2).join(' ');
      fs.rmSync(tmpOut, { force: true });
      throw new Error(`xdelta3 falhou (${result.status}): ${detail}`);
    }
  } else if (format === 'bps' || format === 'ips' || format === 'ups') {
    console.log(`  aplicando patch ${format.toUpperCase()}…`);
    const source = fs.readFileSync(basePath);
    const patch = fs.readFileSync(patchPath);
    const decoder = format === 'bps' ? applyBps : format === 'ips' ? applyIps : applyUps;
    const output = decoder(source, patch);
    fs.writeFileSync(tmpOut, output);
  } else {
    throw new Error(`Formato de patch não suportado: ${edition.patchFormat}`);
  }

  fs.renameSync(tmpOut, outPath);
}

function loadManifest() {
  try {
    const parsed = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
    if (parsed && typeof parsed === 'object' && parsed.roms && typeof parsed.roms === 'object') return parsed;
  } catch {
    /* sem manifest ainda */
  }
  return { generatedAt: null, roms: {} };
}

function saveManifest(manifest) {
  fs.mkdirSync(GAMES_DIR, { recursive: true });
  const cleaned = { generatedAt: manifest.generatedAt, roms: {} };
  for (const game of GAMES) {
    const entries = manifest.roms && manifest.roms[game.id];
    if (!entries || typeof entries !== 'object') continue;
    const kept = {};
    for (const [editionId, info] of Object.entries(entries)) {
      if (!info || !info.path) continue;
      const abs = path.join(ROOT, info.path);
      if (fs.existsSync(abs)) kept[editionId] = info;
    }
    if (Object.keys(kept).length) cleaned.roms[game.id] = kept;
  }
  const total = Object.values(cleaned.roms).reduce((count, editions) => count + Object.keys(editions).length, 0);
  cleaned.generatedAt = total ? new Date().toISOString() : null;
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(cleaned, null, 2) + '\n');
}

async function main() {
  const baseFiles = collectBaseFiles(rawArgs);
  if (!baseFiles.length) {
    console.log('Nenhuma ROM base encontrada.');
    console.log('Coloque seus dumps originais .nds em base-roms/ e rode de novo:');
    console.log('  node build-roms.mjs');
    console.log('Ou passe os caminhos: node build-roms.mjs /caminho/black2.nds /caminho/platinum.nds /caminho/heartgold.nds');
    process.exitCode = 1;
    return;
  }

  console.log(`Analisando ${baseFiles.length} ROM(s) base…`);
  const baseMap = new Map();
  const baseList = [];
  for (const file of baseFiles) {
    const stat = fs.statSync(file);
    if (!stat.isFile() || stat.size < 1024 * 64) continue;
    const hash = await sha256File(file);
    baseMap.set(hash, { path: file, size: stat.size });
    baseList.push({ file, size: stat.size, hash });
  }
  for (const base of baseList) {
    console.log(`  ${path.basename(base.file)} — ${formatBytes(base.size)} — sha256 ${base.hash.slice(0, 12)}…`);
  }

  const manifest = loadManifest();
  const built = [];
  const skipped = [];
  const missingBases = [];
  let xdeltaBin;

  for (const game of GAMES) {
    for (const edition of game.editions) {
      const base = baseMap.get(edition.baseSha256.toLowerCase());
      const label = `${game.title} [${edition.label}]`;
      if (!base) {
        missingBases.push({ game, edition });
        continue;
      }
      if (base.size !== edition.baseSize) {
        console.warn(`\n${label}: ROM base encontrada mas com tamanho diferente (${formatBytes(base.size)} ≠ ${formatBytes(edition.baseSize)}). Pulando.`);
        skipped.push({ game, edition, reason: 'tamanho da base' });
        continue;
      }

      const relativeOut = path.relative(ROOT, outputPathFor(game, edition)).split(path.sep).join('/');
      const outPath = path.join(ROOT, relativeOut);
      const existing = manifest.roms[game.id] && manifest.roms[game.id][edition.id];
      if (!FORCE && existing && fs.existsSync(outPath)) {
        console.log(`\n= ${label}: já existe (${relativeOut}); use --force para refazer.`);
        skipped.push({ game, edition, reason: 'já existe' });
        continue;
      }

      console.log(`\n+ ${label}`);
      console.log(`  base: ${path.basename(base.path)}`);
      try {
        fs.mkdirSync(GAMES_DIR, { recursive: true });
        if (!xdeltaBin) xdeltaBin = findXdelta();
        const patchFile = await downloadPatch(edition);
        await applyPatch(edition, base.path, patchFile, outPath, xdeltaBin);
        const stat = fs.statSync(outPath);
        const hash = await sha256File(outPath);
        manifest.roms[game.id] = manifest.roms[game.id] || {};
        manifest.roms[game.id][edition.id] = {
          path: relativeOut,
          size: stat.size,
          sha256: hash,
          base: path.basename(base.path),
          builtAt: new Date().toISOString(),
        };
        built.push({ game, edition, outPath: relativeOut, size: stat.size });
        console.log(`  pronto: ${relativeOut} (${formatBytes(stat.size)})`);
      } catch (error) {
        console.error(`  falhou: ${error.message}`);
        skipped.push({ game, edition, reason: error.message });
      }
    }
  }

  saveManifest(manifest);

  console.log('\n────────────────────────────────────────');
  if (built.length) {
    console.log(`${built.length} ROM(s) gerada(s):`);
    for (const item of built) console.log(`  • ${item.game.title} [${item.edition.label}] → ${item.outPath}`);
  } else {
    console.log('Nenhuma ROM nova foi gerada.');
  }

  if (missingBases.length) {
    const required = new Map();
    for (const { edition } of missingBases) {
      if (!required.has(edition.baseSha256)) required.set(edition.baseSha256, edition);
    }
    console.log('\nROMs base que ainda faltam (coloque uma cópia original em base-roms/):');
    for (const edition of required.values()) {
      console.log(`  • ${edition.baseName} — ${formatBytes(edition.baseSize)} — sha256 ${edition.baseSha256}`);
    }
  }
  console.log('\nDepois de gerar, recarregue o site: os jogos aparecem com "Jogar agora".');
  console.log('Nada é enviado para servidor; o patch é baixado do repositório público do Hey!Pikachu.');
}

await main();

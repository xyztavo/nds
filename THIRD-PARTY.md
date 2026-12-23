# Créditos e licenças de terceiros

Este projeto é apenas uma página de estudo que empacota os arquivos abaixo.

## EmulatorJS 4.3.0-pre (nightly)

- Site: <https://emulatorjs.org>
- Código: <https://github.com/EmulatorJS/EmulatorJS>
- Licença: GPL-3.0
- Arquivos vendorizados em `data/`: `loader.js`, `emulator.min.js`,
  `emulator.min.css`, `localization/pt-BR.json` (cópia de `pt.json`) e
  `compression/*`, obtidos de `https://cdn.emulatorjs.org/nightly/data/` em
  22/12/2026.
- Inclui a correção de outubro/2026 para distorção de resampling de áudio
  (`getSampleRate()` / `audio_out_rate`) e suporte a `EJS_coreOpts` /
  `EJS_retroarchOpts`.

## Core melonDS para EmulatorJS

- Código: <https://github.com/EmulatorJS/melonDS>
- Base: <https://github.com/melonDS-emu/melonDS> (GPL-3.0)
- Arquivos vendorizados em `data/cores/`: `melonds-wasm.data`,
  `melonds-legacy-wasm.data`, `melonds-thread-wasm.data`,
  `melonds-thread-legacy-wasm.data` e `reports/melonds.json`, do CDN nightly
  do EmulatorJS.

## xdelta3 3.1.0 (ferramenta local)

- Código: <https://github.com/jmacd/xdelta> (tag `v3.1.0`, compilada de fonte)
- Licença: GPL-2.0 (`tools/xdelta3-COPYING.txt`)
- Binário `tools/xdelta3` para Linux x86_64, usado apenas pelo
  `build-roms.mjs` para aplicar patches XDelta às ROMs base do próprio usuário.

## Catálogo Hey!Pikachu

- Capas, capturas e metadados dos hacks: posts e repositório público
  <https://github.com/hp-fanprojects/assets> do Hey!Pikachu
  (<https://midias.heypikachu.com/>). Os patches NDS são baixados sob demanda
  do mesmo repositório; nenhum patch é hospedado neste projeto.
- Hacks citados: Pokémon Boundless Black 2 (magickappy), Pokémon Platinum
  Reforged (smoldice), Pokémon Heartfelt Gold (Trinsic64), Pokémon Following
  Black & White 2 (Kai), Pokémon Timeless Diamond & Spaceless Pearl (Aurum),
  Pokémon Kindred Gold, Pokémon Flucient Platinum (Wib030 e MotElegy) e
  Pokémon Hardlove Gold (kumakuma1). Todos os créditos são dos autores.

## Homebrew incluído em `games/`

- **Delve** v2.5.1 — <https://github.com/pandymic/delve-nds> — código e arte
  própria sob licença MIT (`games/Delve-LICENSE.txt`); licenças de arte e som de
  terceiros em `games/Delve-LICENSES.md`.
- **Blimp Chicken DS** — <https://github.com/My-name-is-TJ/blimp-chicken-ds> —
  CC0 1.0 (`games/BlimpChicken-LICENSE.txt`).
- **The Monty Hall Problem DS** v2.0 — <https://github.com/NotTheOnlyRph/MontyHallDS> —
  MIT (`games/MontyHallDS-LICENSE.txt`).

## Fontes

- **Barlow Condensed** (SIL Open Font License 1.1)
- **IBM Plex Sans** e **IBM Plex Mono** (SIL Open Font License 1.1)
- Arquivos `.woff2` locais em `assets/fonts/`.

## Observação sobre ROMs e BIOS

Nenhuma ROM comercial, BIOS ou dados de jogo proprietários são distribuídos
aqui. Pokémon é marca registrada da Nintendo / Creatures Inc. / GAME FREAK inc.
Este projeto não é afiliado a eles. O `build-roms.mjs` não baixa ROMs
comerciais: ele apenas aplica patches públicos sobre dumps fornecidos pelo
próprio usuário em `base-roms/`.

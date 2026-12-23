# NDS Web — Nintendo DS no navegador

Página estática para rodar **ROMs de Nintendo DS (.nds)** no navegador usando
[EmulatorJS](https://github.com/EmulatorJS/EmulatorJS) 4.3.0-pre (nightly) com o core
**melonDS** compilado para WebAssembly.

Além do player, o site tem um **catálogo de hacks NDS do Hey!Pikachu** (com
ficha técnica, capas, capturas e link direto para o patch) e **três jogos de
homebrew livre já inclusos** que rodam direto no navegador (Delve, Blimp
Chicken DS e The Monty Hall Problem DS). O carregamento de ROM local continua
funcionando para qualquer `.nds` seu.

> Nenhuma ROM comercial, BIOS ou jogo proprietário é distribuído aqui. Os
> patches dos hacks são públicos no repositório do Hey!Pikachu e exigem a ROM
> original da versão base. Os três homebrew incluídos em `games/` têm licença
> livre (MIT e CC0 1.0), com os textos em `games/`. Para ter os hacks Pokémon
> prontos para jogar na sua máquina, use o `build-roms.mjs` com os seus próprios
> dumps originais (veja abaixo).

## Publicação

- Site público: <https://nds.lunai.monster> (Cloudflare Worker `nds-web`, código em <https://github.com/xyztavo/nds>).
- Para publicar de novo: `node cloudflare/deploy.mjs` (requer Wrangler autenticado; usa os arquivos estáticos + `cloudflare/worker.mjs` com headers COOP/COEP e fallback de rotas).
- O deploy público inclui **somente** o site, o catálogo de patches e os três homebrew livres. `base-roms/`, `.cache/`, o `games/local-manifest.json` local e as ROMs comerciais geradas pelo `build-roms.mjs` ficam de fora (veja `.gitignore` e `cloudflare/deploy.mjs`).

## Como rodar

O EmulatorJS usa `fetch` para carregar scripts, WASM e localização, então
**não abra `index.html` direto com `file://`**. Use o servidor incluído, que
envia os headers `Cross-Origin-Opener-Policy`/`Cross-Origin-Embedder-Policy`
para habilitar `SharedArrayBuffer` e o core melonDS com threads (melhor
desempenho e áudio mais estável):

```bash
cd /home/xyztavo/Projects/nds-web-emu
node server.mjs 8000
```

Depois abra <http://localhost:8000>. Também funciona com qualquer servidor
estático (por exemplo `python3 -m http.server 8000`), mas sem os headers o
EmulatorJS cai automaticamente para o core sem threads.

### Pelo catálogo

1. Abra a ficha de um jogo na seção **Catálogo**. Nos hacks, confira a ROM base
   necessária, o tamanho do patch e o SHA-256.
2. Clique em **Aplicar no Hey!Pikachu** para abrir o post e usar o aplicador
   oficial no navegador (com a sua ROM original), ou em **Baixar patch** para
   baixar o patch e aplicar com a ferramenta de sua preferência.
3. Volte a **Meu arquivo**, selecione o `.nds` resultante e clique em
   **Iniciar emulação**.
4. Clique em **Jogar** na tela do EmulatorJS (esse clique é necessário para
   liberar o áudio do navegador).

Os três primeiros cards (**Homebrew livre**: Delve, Blimp Chicken DS e The
Monty Hall Problem DS) já incluem o `.nds`: o botão **Jogar agora no navegador**
carrega o arquivo e abre o emulador direto. Use o filtro **Homebrew livre** para
ver só eles.

### Deixando 3 hacks Pokémon prontos para jogar localmente

O site não baixa ROMs comerciais. Se você tem os dumps originais dos seus
cartuchos, o script `build-roms.mjs` transforma 3 bases em 3 ROMs jogáveis
diretamente no catálogo (e em qualquer outra base compatível que você tiver):

```bash
mkdir -p base-roms
# coloque seus dumps originais .nds aqui, por exemplo:
#   base-roms/black2.nds       (Pokémon Black Version 2 USA/Europe NDSi Enhanced)
#   base-roms/platinum.nds     (Pokémon Platinum Version USA Rev. 1)
#   base-roms/heartgold.nds    (Pokémon HeartGold Version USA)
node build-roms.mjs
```

O script calcula o SHA-256 de cada `.nds` em `base-roms/`, identifica a versão
exata, baixa o patch público do Hey!Pikachu, confere o SHA-256 do patch, aplica
com `tools/xdelta3` (ou decodificador BPS/IPS/UPS embutido) e grava a ROM em
`games/`. Também gera `games/local-manifest.json`; ao recarregar o site, esses
jogos sobem para o topo do catálogo, o contador “Prontos p/ jogar” aumenta e a
ficha mostra **Jogar agora no navegador** e **Baixar .nds**.

Os três exemplos principais e as bases exatas:

- **Pokémon Boundless Black 2** ← Pokémon Black Version 2 (USA, Europe) (NDSi Enhanced), 512 MB
- **Pokémon Platinum Reforged** ← Pokémon Platinum Version (USA) Rev. 1, 128 MB
- **Pokémon Heartfelt Gold** ← Pokémon HeartGold (USA), 128 MB

Você também pode passar arquivos/pastas direto:
`node build-roms.mjs /caminho/black2.nds /caminho/platinum.nds /caminho/heartgold.nds`.
Use `--force` para refazer ROMs já geradas. Nada é enviado para servidor; só o
patch é baixado do GitHub público do Hey!Pikachu.

### Com uma ROM local

1. Arraste (ou clique para escolher) um arquivo `.nds` em **Meu arquivo**, ou
   use o botão **Abrir .nds** na barra superior.
2. Opcionalmente abra **BIOS da DS** e selecione `bios7.bin`, `bios9.bin` e
   `firmware.bin`. Se você não selecionar os três, o melonDS usa o **FreeBIOS**
   embutido e inicia mesmo assim.
3. Clique em **Iniciar emulação**.
4. Clique em **Jogar** na tela do EmulatorJS.

Para parar/trocar de ROM, use **Trocar ROM** (recarrega a página).

## O que esperar

- **Core**: `EJS_core = 'nds'` seleciona o melonDS (`melonds-wasm.data`).
  Sem WebGL2 o EmulatorJS cai para o build `legacy` — os dois estão em
  `data/cores/` para funcionar offline.
- **Threads**: com `server.mjs` (COOP/COEP), `SharedArrayBuffer` fica
  disponível e o app ativa `EJS_threads`, usando `melonds-thread-wasm.data`.
  Em servidor estático sem esses headers, cai para o build sem threads.
- **Áudio**: o runtime foi atualizado para o EmulatorJS 4.3.0-pre, que usa a
  taxa nativa do `AudioContext` no `audio_out_rate` (corrige distorção de
  resampling), e o app configura `EJS_retroarchOpts = { audio_latency: 128 }`
  (buffer maior que os 64 ms padrão, reduzindo estalos/underruns). Com os
  headers do `server.mjs`, o core melonDS roda em thread, o que também ajuda
  no desempenho e na estabilidade do áudio.
- **Links diretos e tela cheia**: abrir `/boundless-black-2` (ou o id de
  qualquer jogo do catálogo) carrega a ROM e já cai no palco do emulador; ao
  clicar em **Jogar**, entra em tela cheia automaticamente. O `server.mjs` faz
  fallback de rotas sem extensão para o `index.html`. Também funciona com o
  título normalizado (`/pokemon-platinum-reforged`, com ou sem acentos/espaços
  codificados) e com edição (`/heartfelt-gold/zoomed-in`). Ao começar um jogo
  pelo catálogo, a URL também passa a refletir o id do jogo; **Trocar ROM**
  volta para `/`.
- **Performance**: é CPU interpretada dentro do WASM, sem JIT. Gen 4/5
  (Diamond/Pearl/Platinum/HGSS/Black/White) são jogos 3D e pesados; em desktop
  moderno fica jogável, em celular tende a engasgar. GBA e homebrew leve rodam
  bem melhor.
- **BIOS**: o melonDS usa o diretório de conteúdo (`/`) como diretório de
  sistema quando não há BIOS configurada. O `app.js` grava os três arquivos
  selecionados na raiz do FS virtual via `EJS_externalFiles`
  (`/bios7.bin`, `/bios9.bin`, `/firmware.bin`). Com BIOS, o boot pode usar
  firmware/menu da DS; sem BIOS, o core cai para FreeBIOS. Se a BIOS for
  inválida ou incompatível o jogo pode abrir em tela branca/preta — nesse caso
  remova os arquivos e use o FreeBIOS.
- **Controles**: teclado e gamepad têm mapeamento padrão; o menu de
  configurações do EmulatorJS (sobre o jogo) permite remapear, ativar tela
  cheia, volume, save states e opções do core (incluindo layout das duas telas).
  Para o touchscreen, use o mouse/toque na tela de baixo.
- **Saves**: o save RAM do jogo (`savefile_directory = "/data/saves"`) e os save
  states do EmulatorJS ficam no IndexedDB/localStorage do navegador, indexados
  pelo nome do arquivo.
- **Privacidade**: o arquivo `.nds` nunca sai do seu computador; o EmulatorJS
  lê o `File` direto via `FileReader`/`arrayBuffer`. O download de um patch
  busca o arquivo diretamente do GitHub do Hey!Pikachu e confere o SHA-256 no
  navegador antes de salvar.
- **Catálogo**: os dados ficam em `catalog-data.js` (títulos, descrições,
  capas, screenshots, edições e caminhos dos patches). O download de patches
  usa `https://raw.githubusercontent.com/hp-fanprojects/assets/main/`; as
  capas e capturas foram trazidas dos posts e do repositório de assets do
  Hey!Pikachu para `assets/catalog/`.

## Estrutura

```
nds-web-emu/
├── index.html              # UI: hero + painel de ROM, catálogo, manual, palco
├── styles.css              # tema "manual de console", responsivo
├── catalog-data.js         # catálogo curado (hacks + homebrew), patches e metadados
├── app.js                  # catálogo, dialog, download de patch, ROM/BIOS e EmulatorJS
├── server.mjs              # servidor local com COOP/COEP (threads + áudio)
├── build-roms.mjs          # aplica patches às suas ROMs base e gera local-manifest.json
├── base-roms/              # coloque aqui seus dumps originais .nds (opcional)
├── tools/
│   ├── xdelta3             # binário xdelta3 3.1.0 (Linux x64, GPL-2.0)
│   ├── xdelta3-COPYING.txt
│   └── patch-format.mjs    # decodificadores IPS/BPS/UPS
├── assets/
│   ├── fonts/              # Barlow Condensed + IBM Plex Sans/Mono (woff2, SIL OFL)
│   └── catalog/
│       ├── covers/         # capas dos jogos (WebP/SVG)
│       └── shots/          # capturas de tela
├── games/                  # homebrew livre incluído (com licenças)
│   ├── delve.nds           # Delve (MIT)
│   ├── blimp-chicken.nds   # Blimp Chicken DS (CC0 1.0)
│   ├── monty-hall-ds.nds   # The Monty Hall Problem DS (MIT)
│   └── *-LICENSE*.txt/md
├── data/                   # runtime do EmulatorJS (vendorizado do CDN nightly 4.3.0-pre)
│   ├── loader.js
│   ├── emulator.min.js
│   ├── emulator.min.css
│   ├── localization/pt-BR.json + pt.json
│   ├── compression/                   # descompactadores usados pelo EJS (7z/zip/rar)
│   └── cores/
│       ├── melonds-wasm.data          # core melonDS (WebGL2)
│       ├── melonds-legacy-wasm.data   # fallback sem WebGL2
│       ├── melonds-thread-wasm.data   # core com threads
│       ├── melonds-thread-legacy-wasm.data
│       └── reports/melonds.json
├── THIRD-PARTY.md
└── README.md
```

## Customizando

Os pontos de configuração ficam em `app.js`, na função `startEmulation()`:

- `EJS_color` / `EJS_backgroundColor`: cores do player (vermelho `#d0202b` e
  fundo `#10100e`).
- `EJS_volume`: volume inicial (0–1).
- `EJS_threads`: ativado automaticamente quando `SharedArrayBuffer` está
  disponível (servido pelo `server.mjs`).
- `EJS_startOnLoaded = true`: pula o botão "Jogar" (pode falhar em bloquear
  áudio por falta de gesto do usuário; prefira deixar `false`).
- Para usar um core alternativo de DS, troque `EJS_core` por `'desmume'` ou
  `'desmume2015'` (os arquivos do core serão baixados do CDN na primeira vez e
  ficam no cache do navegador).
- Para BIOS em formato zip, em vez de `EJS_externalFiles` dá para usar
  `window.EJS_biosUrl = arquivoZip` (o EmulatorJS descompacta na raiz).

## Referências

- EmulatorJS: <https://emulatorjs.org/docs/systems/nintendo-ds>
- Core melonDS do EmulatorJS: <https://github.com/EmulatorJS/melonDS>
- Projetos de decompilação (para estudar o código dos jogos):
  `pret/pokediamond`, `pret/pokeplatinum`, `pret/pokeheartgold`,
  `Project-Holon/aletheia` (Black/White), `fuddlesworth/pokebw2`.
- Emulador nativo: <https://melonds.kuribo64.net>
- Biblioteca e patches do Hey!Pikachu: <https://midias.heypikachu.com/> e
  <https://github.com/hp-fanprojects/assets>
- Homebrew: <https://github.com/pandymic/delve-nds> (MIT),
  <https://github.com/My-name-is-TJ/blimp-chicken-ds> (CC0 1.0) e
  <https://github.com/NotTheOnlyRph/MontyHallDS> (MIT)

(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const CATALOG = window.NDS_CATALOG;
  // Homebrew incluído vem primeiro para dar algo jogável na hora.
  const games = [...CATALOG.games].sort((a, b) => (a.type === 'homebrew' ? 0 : 1) - (b.type === 'homebrew' ? 0 : 1));

  const els = {
    body: document.body,
    error: $('#error'),
    stage: $('#stage'),
    dropzone: $('#dropzone'),
    romInput: $('#rom-input'),
    dropTitle: $('#drop-title'),
    dropSub: $('#drop-sub'),
    startBtn: $('#start-btn'),
    resetBtn: $('#reset-btn'),
    stageTitle: $('#stage-title'),
    statusDot: $('#status-dot'),
    statusText: $('#status-text'),
    biosStatus: $('#bios-status'),
    romLed: $('#rom-led'),
    catalogGrid: $('#catalog-grid'),
    catalogEmpty: $('#catalog-empty'),
    search: $('#catalog-search'),
    dialog: $('#game-dialog'),
    dialogContent: $('#dialog-content'),
    dialogClose: $('#dialog-close'),
    topOpenRom: $('#top-open-rom'),
    heroOpenRom: $('#hero-open-rom'),
  };

  const state = {
    rom: null,
    romGame: null,
    pendingGame: null,
    bios: {
      bios7: null,
      bios9: null,
      firmware: null,
    },
    starting: false,
    filter: 'all',
    query: '',
    dialogGame: null,
    dialogEditionIndex: 0,
    dialogSession: 0,
    patchDownload: null,
    playingHomebrew: false,
    autoFullscreen: false,
    autoStart: false,
    openingRoute: false,
  };

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes)) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    if (bytes < 1024 * 1024 * 1024) {
      const mb = bytes / (1024 * 1024);
      return `${mb >= 100 ? Math.round(mb) : mb.toFixed(1).replace('.', ',')} MB`;
    }
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1).replace('.', ',')} GB`;
  }

  function formatMb(bytes) {
    const mb = bytes / (1024 * 1024);
    return `${mb >= 100 ? Math.round(mb) : mb.toFixed(1).replace('.', ',')} MB`;
  }

  function patchUrl(edition) {
    const encoded = edition.patchPath
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/');
    return CATALOG.patchesBase + encoded;
  }

  function patchExtension(edition) {
    const match = /\.([a-z0-9]+)$/i.exec(edition.patchPath);
    return match ? match[1].toLowerCase() : 'patch';
  }

  function statusClass(status) {
    if (status === 'completa') return 'complete';
    if (status === 'homebrew') return 'homebrew';
    return 'beta';
  }

  function getLocalRom(game, editionId) {
    if (!game.localRoms) return null;
    if (editionId) return game.localRoms[editionId] || null;
    return Object.values(game.localRoms)[0] || null;
  }

  function hasLocalRom(game) {
    return !!(game.localRoms && Object.keys(game.localRoms).length);
  }

  function readyCount() {
    return games.filter((game) => game.type === 'homebrew' || hasLocalRom(game)).length;
  }

  function updateReadyCount() {
    const stat = $('#stat-ready');
    if (stat) stat.textContent = String(readyCount()).padStart(2, '0');
  }

  function normalizeSlug(value) {
    return normalizeText(value)
      .replace(/\.nds$/i, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function routeAliasesFor(game) {
    const aliases = new Set([normalizeSlug(game.id), normalizeSlug(game.title)]);
    for (const alias of [...aliases]) {
      if (alias.startsWith('pokemon-')) aliases.add(alias.slice('pokemon-'.length));
      if (alias.endsWith('-ds')) aliases.add(alias.slice(0, -3));
      if (alias.startsWith('the-')) aliases.add(alias.slice(4));
    }
    const extraAliases = {
      'boundless-black-2': ['black-2', 'black2', 'pokemon-black-2', 'boundless', 'black-2-boundless'],
      'platinum-reforged': ['platinum', 'reforged', 'platinum-pt'],
      'heartfelt-gold': ['heartfelt', 'heartgold', 'heart-gold', 'gold'],
      'following-black-white-2': ['following', 'following-black-2', 'following-white-2', 'following-black-and-white-2', 'black-white-2'],
      'kindred-gold': ['kindred'],
      'hardlove-gold': ['hardlove'],
      'flucient-platinum': ['flucient', 'fluent-platinum'],
      'timeless-diamond-spaceless-pearl': ['timeless', 'timeless-diamond', 'spaceless-pearl', 'timeless-diamond-spaceless-pearl'],
      'delve': ['delve-nds'],
      'monty-hall-ds': ['monty', 'monty-hall'],
      'blimp-chicken': ['blimp', 'blimp-chicken-ds'],
    };
    (extraAliases[game.id] || []).forEach((alias) => aliases.add(alias));
    return aliases;
  }

  function routePathInfo() {
    let pathname = window.location.pathname || '/';
    try {
      pathname = decodeURIComponent(pathname);
    } catch (error) {
      /* mantém o path codificado */
    }
    const segments = pathname.split('/').filter(Boolean);
    if (!segments.length) return null;
    if (segments[0] === 'index.html') return null;
    return {
      slug: normalizeSlug(segments[0]),
      editionSlug: segments[1] ? normalizeSlug(segments[1]) : '',
    };
  }

  function findRoutedGame() {
    const route = routePathInfo();
    if (!route || !route.slug) return null;
    for (const game of games) {
      if (!routeAliasesFor(game).has(route.slug)) continue;
      if (game.type === 'homebrew') {
        return { game, url: game.romPath, filename: game.romFile };
      }
      let edition = null;
      if (route.editionSlug) {
        edition = game.editions.find(
          (item) => normalizeSlug(item.id) === route.editionSlug || normalizeSlug(item.label) === route.editionSlug
        );
      }
      if (!edition && hasLocalRom(game)) {
        edition = game.editions.find((item) => game.localRoms[item.id]) || null;
      }
      if (!edition) edition = game.editions[0] || null;
      const entry = edition && game.localRoms ? game.localRoms[edition.id] : null;
      if (entry) {
        return {
          game,
          editionId: edition.id,
          url: entry.path,
          filename: entry.path.split('/').pop(),
        };
      }
      // Sem ROM local (ex.: site público): abre a ficha do hack com o patch.
      return {
        game,
        editionIndex: edition ? game.editions.indexOf(edition) : 0,
      };
    }
    return null;
  }

  function gameRouteFor(game) {
    return '/' + normalizeSlug(game.id);
  }

  function requestGameFullscreen() {
    if (document.fullscreenElement) return;
    const target = document.querySelector('.emulator-shell');
    if (!target) return;
    const request = target.requestFullscreen || target.webkitRequestFullscreen;
    if (!request) return;
    try {
      const result = request.call(target);
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (error) {
      /* fullscreen bloqueado pelo navegador */
    }
  }

  function showError(message) {
    if (!message) {
      els.error.hidden = true;
      els.error.textContent = '';
      return;
    }
    els.error.textContent = message;
    els.error.hidden = false;
    els.error.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function setStatus(kind, text) {
    if (els.statusDot) els.statusDot.dataset.state = kind;
    if (els.statusText) els.statusText.textContent = text;
  }

  function setRomLed(active, warn) {
    if (!els.romLed) return;
    els.romLed.dataset.state = active ? 'on' : warn ? 'warn' : 'off';
  }

  // ---------------------------------------------------------------------------
  // Catálogo
  // ---------------------------------------------------------------------------

  function gameMatches(game) {
    if (state.filter === 'hack' && game.type !== 'hack') return false;
    if (state.filter === 'homebrew' && game.type !== 'homebrew') return false;
    if (state.filter === 'completa' && !(game.type === 'hack' && game.status === 'completa')) return false;

    const query = normalizeText(state.query).trim();
    if (!query) return true;

    const haystack = normalizeText(
      [
        game.title,
        game.tagline,
        game.developer,
        game.license || '',
        ...(game.editions || []).map((edition) => `${edition.baseName} ${edition.label}`),
      ].join(' ')
    );
    return query.split(/\s+/).every((term) => haystack.includes(term));
  }

  function cardMeta(game) {
    if (game.type === 'homebrew') {
      return `${game.license} · ${formatBytes(game.romSize)}`;
    }
    const edition = game.editions[0];
    return `${game.version} · ${edition.patchFormat} · ${formatMb(edition.patchSize)}`;
  }

  function cardBase(game) {
    if (game.type === 'homebrew') return 'Roda direto no navegador';
    const names = game.editions.map((edition) => edition.baseName);
    return [...new Set(names)].join(' / ');
  }

  function renderCatalog() {
    const priority = (game) => {
      if (game.type === 'homebrew') return 0;
      if (hasLocalRom(game)) return 1;
      return 2;
    };
    const visible = games
      .filter(gameMatches)
      .sort((a, b) => priority(a) - priority(b));
    els.catalogGrid.innerHTML = visible
      .map((game) => {
        const badgeClass = statusClass(game.status);
        const kind = game.type === 'homebrew' ? 'Homebrew' : 'Hack NDS';
        const foot = game.type === 'homebrew' || hasLocalRom(game) ? 'Jogar agora' : 'Ver ficha e patch';
        return `
          <article class="game-card" data-id="${escapeHtml(game.id)}" data-type="${escapeHtml(game.type)}">
            <button class="card-link" type="button" data-open="${escapeHtml(game.id)}" aria-label="Ver detalhes de ${escapeHtml(game.title)}"></button>
            <div class="card-media">
              <img src="${escapeHtml(game.cover)}" alt="" width="800" height="480" loading="lazy" decoding="async">
              <span class="badge badge-${badgeClass}">${escapeHtml(game.statusLabel)}</span>
              <span class="card-kind">${kind}</span>
            </div>
            <div class="card-body">
              <p class="card-meta">${escapeHtml(cardMeta(game))}</p>
              <h3>${escapeHtml(game.title)}</h3>
              <p class="card-base">${escapeHtml(cardBase(game))}</p>
              <p class="card-foot"><span>${foot}</span><span aria-hidden="true">→</span></p>
            </div>
          </article>`;
      })
      .join('');

    els.catalogEmpty.hidden = visible.length > 0;
  }

  els.catalogGrid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-open]');
    if (!button) return;
    const game = games.find((item) => item.id === button.dataset.open);
    if (game) openGameDialog(game);
  });

  $$('.filter-btn').forEach((button) => {
    button.addEventListener('click', () => {
      state.filter = button.dataset.filter;
      $$('.filter-btn').forEach((item) => {
        const active = item === button;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderCatalog();
    });
  });

  els.search.addEventListener('input', () => {
    state.query = els.search.value;
    renderCatalog();
  });

  // ---------------------------------------------------------------------------
  // Dialog de jogo
  // ---------------------------------------------------------------------------

  function editionDetails(edition) {
    return `
      <div class="dlg-edition-info">
        <p class="dlg-edition-label">ROM base necessária</p>
        <p class="dlg-edition-base">${escapeHtml(edition.baseName)}</p>
        <p class="dlg-edition-meta">${formatBytes(edition.baseSize)} · ${escapeHtml(edition.patchFormat)} · patch de ${formatMb(edition.patchSize)}</p>
      </div>`;
  }

  function specsMarkup(game, edition) {
    const rows = [];
    rows.push(['Desenvolvedor', game.developer]);
    rows.push(['Versão', game.version]);
    rows.push(['Plataforma', 'Nintendo DS (.nds)']);
    rows.push(['Idioma', game.language]);
    rows.push(['Atualização', game.updated]);
    rows.push(['Formato do patch', edition.patchFormat]);
    rows.push(['ROM base', edition.baseName]);
    rows.push(['Tamanho da base', formatBytes(edition.baseSize)]);
    rows.push([
      'SHA-256 da base',
      `<span class="sha-wrap"><code>${escapeHtml(edition.baseSha256)}</code><button class="copy-btn" type="button" data-copy="${escapeHtml(edition.baseSha256)}">Copiar</button></span>`,
    ]);
    rows.push([
      'SHA-256 do patch',
      `<span class="sha-wrap"><code>${escapeHtml(edition.patchSha256)}</code><button class="copy-btn" type="button" data-copy="${escapeHtml(edition.patchSha256)}">Copiar</button></span>`,
    ]);

    return rows
      .map(
        ([label, value]) => `
          <div class="spec-row">
            <dt>${escapeHtml(label)}</dt>
            <dd>${label.startsWith('SHA-256') ? value : escapeHtml(value)}</dd>
          </div>`
      )
      .join('');
  }

  function renderHackDialog(game) {
    const edition = game.editions[state.dialogEditionIndex] || game.editions[0];
    const editionOptions = game.editions
      .map(
        (item, index) =>
          `<option value="${index}"${index === state.dialogEditionIndex ? ' selected' : ''}>${escapeHtml(item.label)}</option>`
      )
      .join('');
    const shots = (game.shots || [])
      .map(
        (src, index) => `
          <figure class="dlg-shot">
            <img src="${escapeHtml(src)}" alt="Captura de ${escapeHtml(game.title)} ${index + 1}" loading="lazy" decoding="async" width="720" height="480">
          </figure>`
      )
      .join('');

    els.dialogContent.innerHTML = `
      <div class="dlg-top">
        <figure class="dlg-cover">
          <img src="${escapeHtml(game.cover)}" alt="" width="800" height="480">
        </figure>
        <div class="dlg-head">
          <p class="eyebrow eyebrow-dark"><span aria-hidden="true"></span>Hack NDS · Hey!Pikachu</p>
          <h2 id="dlg-title">${escapeHtml(game.title)}</h2>
          <p class="dlg-tagline">${escapeHtml(game.tagline)}</p>
          <div class="dlg-tags">
            <span class="badge badge-${statusClass(game.status)}">${escapeHtml(game.statusLabel)}</span>
            <span class="tag-mono">${escapeHtml(game.version)}</span>
            <span class="tag-mono">${escapeHtml(game.language)}</span>
            <span class="tag-mono">por ${escapeHtml(game.developer)}</span>
          </div>
          <p class="dlg-desc">${escapeHtml(game.description)}</p>
          <ul class="feature-list">
            ${game.features.map((feature) => `<li>${escapeHtml(feature)}</li>`).join('')}
          </ul>
        </div>
      </div>

      ${shots ? `<div class="dlg-shots" aria-label="Capturas de tela">${shots}</div>` : ''}

      <div class="dlg-bottom">
        <section class="spec-block" aria-label="Ficha técnica">
          <h3>Ficha técnica</h3>
          <dl class="spec-list">${specsMarkup(game, edition)}</dl>
        </section>

        <section class="action-block" aria-label="Baixar e aplicar">
          <h3>Obter o jogo</h3>
          <p class="action-note">
            Este hack não é distribuído pronto. Use sua ROM original da versão indicada e aplique o patch — ou jogue direto se a ROM já tiver sido gerada localmente.
          </p>

          ${
            game.editions.length > 1
              ? `<label class="field-label" for="dlg-edition">Edição</label>
                 <select id="dlg-edition" class="select-input">${editionOptions}</select>`
              : ''
          }

          <div id="dlg-edition-details">${editionDetails(edition)}</div>

          <div class="action-buttons">
            <div id="dlg-local-slot"></div>
            <a class="btn btn-primary btn-block" id="dlg-apply" href="${escapeHtml(game.postUrl)}" target="_blank" rel="noopener">
              Aplicar no Hey!Pikachu <span aria-hidden="true">↗</span>
            </a>
            <button class="btn btn-solid btn-block" id="dlg-download" type="button">
              Baixar patch (${escapeHtml(edition.patchFormat)} · ${formatMb(edition.patchSize)})
            </button>
            <button class="btn btn-outline btn-block" id="dlg-open-rom" type="button">
              Já tenho a ROM: abrir .nds
            </button>
          </div>
          <p class="dlg-status" id="dlg-status" role="status" aria-live="polite"></p>

          <ol class="mini-steps">
            <li>Tenha a ROM base original listada na ficha.</li>
            <li>Aplique o patch pelo aplicador do Hey!Pikachu (valida o SHA-256) ou use o patch baixado.</li>
            <li>Volte aqui e abra o <code>.nds</code> gerado em “Meu arquivo”.</li>
          </ol>
        </section>
      </div>`;

    wireHackDialog(game);
  }

  function renderHomebrewDialog(game) {
    const shots = (game.shots || [])
      .map(
        (src, index) => `
          <figure class="dlg-shot">
            <img src="${escapeHtml(src)}" alt="Captura de ${escapeHtml(game.title)} ${index + 1}" loading="lazy" decoding="async" width="384" height="576">
          </figure>`
      )
      .join('');
    const shotsBlock = shots ? `<div class="dlg-shots dlg-shots-portrait" aria-label="Capturas de tela">${shots}</div>` : '';
    els.dialogContent.innerHTML = `
      <div class="dlg-top">
        <figure class="dlg-cover">
          <img src="${escapeHtml(game.cover)}" alt="" width="800" height="480">
        </figure>
        <div class="dlg-head">
          <p class="eyebrow eyebrow-dark"><span aria-hidden="true"></span>Homebrew livre · ${escapeHtml(game.license)}</p>
          <h2 id="dlg-title">${escapeHtml(game.title)}</h2>
          <p class="dlg-tagline">${escapeHtml(game.tagline)}</p>
          <div class="dlg-tags">
            <span class="badge badge-homebrew">${escapeHtml(game.statusLabel)}</span>
            <span class="tag-mono">${escapeHtml(game.license)}</span>
            <span class="tag-mono">${formatBytes(game.romSize)}</span>
            <span class="tag-mono">por ${escapeHtml(game.developer)}</span>
          </div>
          <p class="dlg-desc">${escapeHtml(game.description)}</p>
          <ul class="feature-list">
            ${game.features.map((feature) => `<li>${escapeHtml(feature)}</li>`).join('')}
          </ul>
        </div>
      </div>

      ${shotsBlock}

      <div class="dlg-bottom dlg-bottom-single">
        <section class="spec-block" aria-label="Ficha técnica">
          <h3>Ficha técnica</h3>
          <dl class="spec-list">
            <div class="spec-row"><dt>Autor</dt><dd>${escapeHtml(game.developer)}</dd></div>
            <div class="spec-row"><dt>Licença</dt><dd><a href="${escapeHtml(game.licenseUrl)}" target="_blank" rel="noopener">${escapeHtml(game.license)}</a> (arquivo local${game.extraLicensesUrl ? ` · <a href="${escapeHtml(game.extraLicensesUrl)}" target="_blank" rel="noopener">licenças de terceiros</a>` : ''})</dd></div>
            <div class="spec-row"><dt>Código-fonte</dt><dd><a href="${escapeHtml(game.repoUrl)}" target="_blank" rel="noopener">${escapeHtml(game.repoUrl.replace('https://', ''))}</a></dd></div>
            <div class="spec-row"><dt>Arquivo</dt><dd><code>${escapeHtml(game.romFile)}</code> · ${formatBytes(game.romSize)}</dd></div>
            <div class="spec-row"><dt>BIOS</dt><dd>Não precisa — roda direto no melonDS</dd></div>
          </dl>
        </section>

        <section class="action-block" aria-label="Jogar agora">
          <h3>Jogar agora</h3>
          <p class="action-note">
            Este arquivo <code>.nds</code> está incluído no site, sob a licença indicada, e não precisa de ROM base nem patch.
            A emulação roda inteiramente no seu navegador.
          </p>
          <div class="action-buttons">
            <button class="btn btn-primary btn-block" id="dlg-play-homebrew" type="button">
              Jogar agora no navegador
            </button>
            <a class="btn btn-outline btn-block" href="${escapeHtml(game.romPath)}" download="${escapeHtml(game.romFile)}">
              Baixar .nds (${formatBytes(game.romSize)})
            </a>
            <a class="btn btn-ghost btn-block" href="${escapeHtml(game.repoUrl)}" target="_blank" rel="noopener">
              Ver repositório <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p class="dlg-status" id="dlg-status" role="status" aria-live="polite"></p>
        </section>
      </div>`;

    const playBtn = $('#dlg-play-homebrew');
    playBtn.addEventListener('click', () => playHomebrew(game, playBtn));
  }

  function updateHackEdition(game) {
    const edition = game.editions[state.dialogEditionIndex];
    if (!edition) return;
    const details = $('#dlg-edition-details');
    if (details) details.innerHTML = editionDetails(edition);
    const specs = $('.spec-list');
    if (specs) specs.innerHTML = specsMarkup(game, edition);
    const download = $('#dlg-download');
    if (download && !state.patchDownload) {
      download.textContent = `Baixar patch (${edition.patchFormat} · ${formatMb(edition.patchSize)})`;
    }
    renderLocalSlot(game);
    wireCopyButtons();
  }

  function wireHackDialog(game) {
    const editionSelect = $('#dlg-edition');
    if (editionSelect) {
      editionSelect.addEventListener('change', () => {
        state.dialogEditionIndex = Number(editionSelect.value) || 0;
        updateHackEdition(game);
      });
    }
    const download = $('#dlg-download');
    if (download) {
      download.addEventListener('click', () => togglePatchDownload(game, download));
    }
    const openRom = $('#dlg-open-rom');
    if (openRom) {
      openRom.addEventListener('click', () => {
        state.pendingGame = game;
        els.romInput.value = '';
        closeDialog();
        els.romInput.click();
      });
    }
    renderLocalSlot(game);
    wireCopyButtons();
  }

  function renderLocalSlot(game) {
    const slot = $('#dlg-local-slot');
    if (!slot) return;
    const edition = game.editions[state.dialogEditionIndex];
    const local = edition ? getLocalRom(game, edition.id) : null;
    if (!local) {
      slot.innerHTML = '';
      return;
    }
    const filename = local.path.split('/').pop();
    slot.innerHTML = `
      <div class="local-rom-box">
        <p class="local-rom-title">ROM já gerada neste servidor</p>
        <p class="local-rom-file">${escapeHtml(local.path)} · ${formatBytes(local.size)}</p>
        <button class="btn btn-primary btn-block" id="dlg-play-local" type="button">Jogar agora no navegador</button>
        <a class="btn btn-outline btn-block" href="${escapeHtml(local.path)}" download="${escapeHtml(filename)}">
          Baixar .nds (${formatBytes(local.size)})
        </a>
      </div>`;
    const playBtn = $('#dlg-play-local');
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        playRomFromUrl(local.path, filename, game, playBtn);
      });
    }
  }

  function wireCopyButtons() {
    $$('.copy-btn').forEach((button) => {
      if (button.dataset.wired) return;
      button.dataset.wired = '1';
      button.addEventListener('click', async () => {
        const text = button.dataset.copy || '';
        const ok = await copyText(text);
        const status = $('#dlg-status');
        if (status) status.textContent = ok ? 'SHA-256 copiado.' : 'Não foi possível copiar. Selecione o texto manualmente.';
        if (ok) {
          const previous = button.textContent;
          button.textContent = 'Copiado';
          setTimeout(() => { if (button.isConnected) button.textContent = previous; }, 1400);
        }
      });
    });
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) { /* tenta fallback */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function openGameDialog(game, editionIndex = 0) {
    state.dialogGame = game;
    state.dialogEditionIndex = Math.max(0, Math.min(game.editions ? game.editions.length - 1 : 0, editionIndex));
    state.dialogSession += 1;
    state.patchDownload = null;
    if (game.type === 'homebrew') renderHomebrewDialog(game);
    else renderHackDialog(game);
    if (typeof els.dialog.showModal === 'function') {
      if (!els.dialog.open) els.dialog.showModal();
    } else {
      els.dialog.setAttribute('open', '');
    }
    document.body.classList.add('dialog-open');
    els.dialog.scrollTop = 0;
    const inner = els.dialog.querySelector('.dialog-inner');
    if (inner) inner.scrollTop = 0;
  }

  function closeDialog() {
    if (state.patchDownload) {
      state.patchDownload.controller.abort();
      state.patchDownload = null;
    }
    state.dialogSession += 1;
    if (els.dialog.open && typeof els.dialog.close === 'function') els.dialog.close();
    else els.dialog.removeAttribute('open');
    document.body.classList.remove('dialog-open');
  }

  els.dialogClose.addEventListener('click', closeDialog);
  els.dialog.addEventListener('click', (event) => {
    if (event.target === els.dialog) closeDialog();
  });
  els.dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    if (state.patchDownload) {
      state.patchDownload.controller.abort();
      state.patchDownload = null;
    }
    state.dialogSession += 1;
  });

  // ---------------------------------------------------------------------------
  // Download de patch (fetch em streaming + verificação SHA-256)
  // ---------------------------------------------------------------------------

  async function togglePatchDownload(game, button) {
    const session = state.dialogSession;
    const status = $('#dlg-status');
    const edition = game.editions[state.dialogEditionIndex];

    if (state.patchDownload) {
      state.patchDownload.controller.abort();
      return;
    }
    if (!edition) return;

    const controller = new AbortController();
    state.patchDownload = { controller };
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Cancelar download';
    if (status) status.textContent = 'Conectando ao repositório do Hey!Pikachu…';

    try {
      const url = patchUrl(edition);
      const response = await fetch(url, { signal: controller.signal, mode: 'cors' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const total = Number(response.headers.get('content-length')) || edition.patchSize;
      const chunks = [];
      let loaded = 0;

      if (response.body && response.body.getReader) {
        const reader = response.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          loaded += value.length;
          if (session === state.dialogSession && status) {
            const pct = total ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
            status.textContent = `Baixando patch… ${pct}% (${formatBytes(loaded)} de ${formatBytes(total)})`;
          }
        }
      } else {
        const buffer = await response.arrayBuffer();
        chunks.push(new Uint8Array(buffer));
        loaded = buffer.byteLength;
      }

      if (session !== state.dialogSession) return;

      if (status) status.textContent = 'Verificando integridade do patch…';
      const blob = new Blob(chunks, { type: 'application/octet-stream' });
      const data = new Uint8Array(await blob.arrayBuffer());
      if (window.crypto && crypto.subtle) {
        const digest = await crypto.subtle.digest('SHA-256', data);
        const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
        if (hash !== edition.patchSha256.toLowerCase()) {
          throw new Error('O arquivo baixado não corresponde ao SHA-256 esperado. Nada foi salvo; tente novamente.');
        }
      }

      const filename = `${game.id}-${edition.id}.${patchExtension(edition)}`;
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);

      if (status) status.textContent = `Patch salvo: ${filename} (${formatBytes(loaded)}). Aplique-o à sua ROM base.`;
    } catch (error) {
      if (error && error.name === 'AbortError') {
        if (status) status.textContent = 'Download cancelado.';
      } else if (status) {
        status.textContent = `Falha no download: ${error && error.message ? error.message : 'erro desconhecido'}.`;
      }
    } finally {
      if (state.patchDownload && state.patchDownload.controller === controller) {
        state.patchDownload = null;
      }
      if (button.isConnected) {
        const current = game.editions[state.dialogEditionIndex] || edition;
        button.removeAttribute('aria-busy');
        button.textContent = `Baixar patch (${current ? current.patchFormat : 'patch'} · ${current ? formatMb(current.patchSize) : ''})`;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Homebrew: carregar .nds local e iniciar direto
  // ---------------------------------------------------------------------------

  async function playRomFromUrl(url, filename, game, button) {
    if (state.playingHomebrew) return;
    state.playingHomebrew = true;
    const fromRoute = !button;
    const status = $('#dlg-status');
    const previousLabel = button ? button.textContent : '';
    if (button) {
      button.disabled = true;
      button.textContent = 'Carregando .nds…';
      if (status) status.textContent = `Buscando ${filename}…`;
    }
    state.autoStart = fromRoute;
    if (fromRoute) {
      state.openingRoute = true;
      document.body.classList.add('is-playing');
      els.stage.hidden = false;
      if (els.stageTitle) els.stageTitle.textContent = game.title;
      setStatus('loading', 'Carregando ROM…');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = await response.arrayBuffer();
      const file = new File([buffer], filename, { type: 'application/octet-stream' });
      if (els.dialog && els.dialog.open) closeDialog();
      selectRom(file, game);
      startEmulation();
    } catch (error) {
      const message = `Não foi possível carregar o jogo: ${error && error.message ? error.message : 'erro desconhecido'}.`;
      if (status) status.textContent = message;
      if (button) {
        button.disabled = false;
        button.textContent = previousLabel;
      }
      if (fromRoute) {
        state.openingRoute = false;
        state.autoFullscreen = false;
        document.body.classList.remove('is-playing');
        els.stage.hidden = true;
        showError(message);
      }
    } finally {
      state.playingHomebrew = false;
    }
  }

  function playHomebrew(game, button) {
    return playRomFromUrl(game.romPath, game.romFile, game, button);
  }

  // ---------------------------------------------------------------------------
  // Seleção de ROM local
  // ---------------------------------------------------------------------------

  function selectRom(file, game) {
    if (!file) return;

    if (!/\.nds$/i.test(file.name)) {
      showError('Formato não reconhecido. Selecione uma ROM de Nintendo DS com extensão .nds.');
      setRomLed(false, true);
      return;
    }

    state.rom = file;
    state.romGame = game || null;
    showError('');

    els.dropTitle.textContent = file.name;
    const details = [formatBytes(file.size)];
    if (state.romGame) details.push(state.romGame.title);
    details.push('clique para trocar');
    els.dropSub.textContent = details.join(' · ');
    els.dropzone.classList.add('has-file');
    els.startBtn.disabled = false;
    setRomLed(true, false);
  }

  function openRomPicker() {
    state.pendingGame = null;
    els.romInput.value = '';
    els.romInput.click();
  }

  els.topOpenRom.addEventListener('click', openRomPicker);
  els.heroOpenRom.addEventListener('click', openRomPicker);

  els.romInput.addEventListener('change', () => {
    const file = els.romInput.files && els.romInput.files[0] ? els.romInput.files[0] : null;
    const pending = state.pendingGame;
    state.pendingGame = null;
    if (file) selectRom(file, pending);
  });

  ['dragenter', 'dragover'].forEach((eventName) => {
    els.dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      els.dropzone.classList.add('dragover');
    });
  });

  ['dragleave', 'dragend'].forEach((eventName) => {
    els.dropzone.addEventListener(eventName, () => {
      els.dropzone.classList.remove('dragover');
    });
  });

  els.dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    els.dropzone.classList.remove('dragover');
    const file = event.dataTransfer && event.dataTransfer.files ? event.dataTransfer.files[0] : null;
    if (file) {
      state.pendingGame = null;
      selectRom(file);
    }
  });

  window.addEventListener('dragover', (event) => event.preventDefault());
  window.addEventListener('drop', (event) => event.preventDefault());

  // ---------------------------------------------------------------------------
  // BIOS
  // ---------------------------------------------------------------------------

  function updateBiosStatus() {
    const selected = Object.values(state.bios).filter(Boolean).length;

    if (selected === 0) {
      els.biosStatus.textContent = 'Nenhum BIOS selecionado — será usado o FreeBIOS do melonDS.';
    } else if (selected < 3) {
      els.biosStatus.textContent = `${selected} de 3 arquivos selecionados — complete os três para usar a BIOS original (por enquanto será usado o FreeBIOS).`;
    } else {
      els.biosStatus.textContent = 'BIOS completa: o jogo vai usar os três arquivos selecionados.';
    }
  }

  function wireBiosInput(key) {
    const input = document.getElementById(key);
    const nameEl = document.getElementById(`${key}-name`);
    const pill = input.closest('.file-pill');

    input.addEventListener('change', () => {
      const file = input.files && input.files[0] ? input.files[0] : null;
      state.bios[key] = file;

      if (file) {
        nameEl.textContent = `${file.name} (${formatBytes(file.size)})`;
        nameEl.title = file.name;
        pill.classList.add('has-file');
      } else {
        nameEl.textContent = 'não selecionado';
        nameEl.title = '';
        pill.classList.remove('has-file');
      }

      updateBiosStatus();
    });
  }

  Object.keys(state.bios).forEach(wireBiosInput);

  // ---------------------------------------------------------------------------
  // Emulação
  // ---------------------------------------------------------------------------

  function resetToSetup() {
    if (state.starting) {
      const ok = window.confirm(
        'Recarregar a página e trocar de ROM? O progresso que o jogo ainda não salvou pode ser perdido.'
      );
      if (!ok) return;
    }
    if (state.autoFullscreen || routePathInfo()) {
      window.location.assign('/');
      return;
    }
    window.location.reload();
  }

  function startEmulation() {
    if (!state.rom || state.starting) return;
    state.starting = true;

    els.startBtn.disabled = true;
    els.startBtn.textContent = 'Carregando…';
    showError('');

    state.openingRoute = false;
    state.autoFullscreen = true;
    document.body.classList.add('is-playing');
    els.stage.hidden = false;
    if (els.stageTitle) els.stageTitle.textContent = state.romGame ? state.romGame.title : state.rom.name;
    setStatus('loading', 'Carregando…');
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (state.romGame) {
      try {
        window.history.replaceState(null, '', gameRouteFor(state.romGame));
      } catch (error) {
        /* histórico indisponível */
      }
    }

    // Configuração do EmulatorJS. Precisa existir em window antes de carregar o loader.
    window.EJS_player = '#game';
    window.EJS_core = 'nds'; // usa o core melonDS por padrão
    window.EJS_gameUrl = state.rom; // File é suportado diretamente pelo EmulatorJS
    window.EJS_gameName = state.romGame
      ? state.romGame.id
      : state.rom.name.replace(/\.nds$/i, '');
    window.EJS_pathtodata = 'data/';
    window.EJS_language = 'pt-BR';
    // Com os headers COOP/COEP (server.mjs) o SharedArrayBuffer fica disponível
    // e o core roda em modo thread, reduzindo engasgos e chiado no áudio.
    window.EJS_threads = typeof SharedArrayBuffer !== 'undefined' && window.crossOriginIsolated;
    window.EJS_color = '#d0202b';
    window.EJS_backgroundColor = '#10100e';
    window.EJS_volume = 0.6;
    // Buffer de áudio maior (128 ms em vez dos 64 ms padrão) para evitar
    // underruns/estalos em jogos pesados; o resampling já usa a taxa nativa.
    window.EJS_retroarchOpts = { audio_latency: 128 };
    window.EJS_startOnLoaded = false; // deixa o botão "Iniciar Jogo" do EJS controlar o gesto de áudio

    const { bios7, bios9, firmware } = state.bios;
    if (bios7 && bios9 && firmware) {
      // O core procura bios7.bin / bios9.bin / firmware.bin na raiz do FS virtual
      // (diretório de conteúdo), que é onde o EmulatorJS grava a ROM.
      window.EJS_externalFiles = {
        '/bios7.bin': bios7,
        '/bios9.bin': bios9,
        '/firmware.bin': firmware,
      };
    }

    window.EJS_ready = () => {
      if (state.autoStart) {
        state.autoStart = false;
        setStatus('ready', 'Iniciando…');
        window.setTimeout(() => {
          const startBtn = document.querySelector('.ejs_start_button');
          if (startBtn) startBtn.click();
        }, 30);
        return;
      }
      setStatus('ready', 'Pronto — clique em “Jogar”');
    };

    window.EJS_onGameStart = () => {
      if (state.autoFullscreen && !document.fullscreenElement) {
        setStatus('running', 'Rodando — clique na tela para ativar o som e tela cheia');
      } else {
        setStatus('running', 'Em execução');
      }
    };

    const script = document.createElement('script');
    script.src = 'data/loader.js';
    script.onerror = () => {
      setStatus('error', 'Falha ao carregar o EmulatorJS');
      showError(
        'Não foi possível carregar data/loader.js. O projeto precisa ser servido por HTTP ' +
          '(ex.: python3 -m http.server 8000 na pasta nds-web-emu). Abrir index.html via file:// não funciona.'
      );
    };
    document.body.appendChild(script);
  }

  els.startBtn.addEventListener('click', () => {
    state.autoStart = false;
    startEmulation();
  });
  els.resetBtn.addEventListener('click', resetToSetup);

  async function loadLocalManifest() {
    try {
      const response = await fetch('games/local-manifest.json', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      if (!data || typeof data.roms !== 'object') return;
      for (const game of games) {
        if (game.type !== 'hack') continue;
        const entries = data.roms[game.id];
        if (entries && typeof entries === 'object') game.localRoms = entries;
      }
    } catch (error) {
      /* sem ROMs locais geradas */
    } finally {
      updateReadyCount();
      renderCatalog();
    }
  }

  async function tryAutoOpenRoute() {
    const routed = findRoutedGame();
    if (!routed) return;
    if (!routed.url) {
      openGameDialog(routed.game, routed.editionIndex || 0);
      return;
    }
    state.autoFullscreen = true;
    await playRomFromUrl(routed.url, routed.filename, routed.game, null);
  }

  // Em rotas /nome-da-rom, o primeiro clique em "Jogar" também entra em tela cheia.
  document.addEventListener(
    'click',
    (event) => {
      if (!state.autoFullscreen) return;
      const target = event.target && event.target.closest ? event.target.closest('.ejs_start_button') : null;
      if (target) requestGameFullscreen();
    },
    true
  );

  // Guarda os AudioContexts criados pelo EmulatorJS para retomar o som no
  // primeiro gesto quando a ROM inicia automaticamente por rota direta.
  function trackAudioContexts() {
    if (window.__ndsAudioPatched) return;
    const Native = window.AudioContext || window.webkitAudioContext;
    if (!Native) return;
    window.__ndsAudioContexts = [];
    class TrackedAudioContext extends Native {
      constructor(...args) {
        super(...args);
        window.__ndsAudioContexts.push(this);
      }
    }
    window.AudioContext = TrackedAudioContext;
    if (window.webkitAudioContext) window.webkitAudioContext = TrackedAudioContext;
    window.__ndsAudioPatched = true;
  }

  function onFirstGesture() {
    for (const ctx of window.__ndsAudioContexts || []) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    }
    if (state.autoFullscreen && !document.fullscreenElement) requestGameFullscreen();
    if (els.statusText && els.statusText.textContent.includes('clique na tela')) {
      setStatus('running', 'Em execução');
    }
  }

  trackAudioContexts();
  document.addEventListener('pointerdown', onFirstGesture, true);
  document.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
  document.addEventListener('keydown', onFirstGesture, true);

  renderCatalog();
  updateReadyCount();
  updateBiosStatus();
  loadLocalManifest().then(tryAutoOpenRoute);
})();

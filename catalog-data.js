'use strict';

// Catálogo curado. Os hacks apontam para os patches públicos do Hey!Pikachu
// (github.com/hp-fanprojects/assets); nenhuma ROM original é distribuída.
window.NDS_CATALOG = {
  patchesBase: 'https://raw.githubusercontent.com/hp-fanprojects/assets/main/',
  games: [
    {
      id: 'boundless-black-2',
      type: 'hack',
      title: 'Pokémon Boundless Black 2',
      tagline: 'Black 2 expandido com Johto inteira, 1.025 Pokémon e Mega Evolução.',
      developer: 'magickappy',
      version: 'v1.1.0',
      status: 'completa',
      statusLabel: 'Completa',
      language: 'Inglês',
      updated: '13 dez 2026',
      cover: 'assets/catalog/covers/pokemon-boundless-black-2.webp',
      shots: [
        'assets/catalog/shots/pokemon-boundless-black-2/01.webp',
        'assets/catalog/shots/pokemon-boundless-black-2/02.webp',
        'assets/catalog/shots/pokemon-boundless-black-2/03.webp'
      ],
      description:
        'Black 2 com muito mais conteúdo: todos os 1.025 Pokémon das gerações I a IX, Johto como segunda região completa, novas histórias e treinadores com equipes refeitas. Mega Evolução e Reversão Primordial estão de volta, e os Gigantamax viram variantes Mega.',
      features: [
        '1.025 Pokémon das gerações I a IX',
        'Johto completa: oito insígnias, Liga e Red no Mt. Silver',
        'Mega Evolução, Reversão Primordial e golpes modernos',
        'Dificuldade elevada e treinadores reequilibrados'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-boundless-black-2.html',
      editions: [
        {
          id: 'black-2',
          label: 'Black 2 — v1.1.0',
          baseName: 'Pokémon Black Version 2 (USA, Europe) (NDSi Enhanced)',
          baseSize: 536870912,
          baseSha256: '2e6b2415354aa41471bc7617068dce059a59931bf5c4348a264f8043f297683a',
          patchPath: 'patches/pokemon-boundless-black-2/v1-1-0/boundless-b-2-v1.1.0.xdelta',
          patchSize: 76218083,
          patchFormat: 'XDelta',
          patchSha256: 'f5114662588c1c8862e413168b35009b1ee5835ee36e0a6254e30b060523d516'
        }
      ]
    },
    {
      id: 'platinum-reforged',
      type: 'hack',
      title: 'Pokémon Platinum Reforged',
      tagline: 'Sinnoh com o motor de batalha da quinta geração e visual refeito.',
      developer: 'smoldice',
      version: 'v0.7.4-beta',
      status: 'beta',
      statusLabel: 'Beta jogável',
      language: 'Inglês',
      updated: '22 dez 2026',
      cover: 'assets/catalog/covers/pokemon-platinum-reforged.webp',
      shots: [
        'assets/catalog/shots/pokemon-platinum-reforged/01.webp',
        'assets/catalog/shots/pokemon-platinum-reforged/02.webp',
        'assets/catalog/shots/pokemon-platinum-reforged/03.webp'
      ],
      description:
        'Platinum com batalhas no estilo Black 2 e White 2, mapas retexturizados e sistemas modernos costurados à aventura original. Ginásios, Elite Four e Cynthia ganharam salas próprias, e o save do Platinum original continua funcionando.',
      features: [
        'Motor de batalha da quinta geração',
        '21 Hidden Grottoes e Pokémon seguindo você',
        'Selvagens visíveis e Medal Rally completo',
        'Beta com aventura completa — faça backup do save'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-platinum-reforged.html',
      editions: [
        {
          id: 'english',
          label: 'Inglês — v0.7.4-beta',
          baseName: 'Pokémon Platinum Version (USA) Rev. 1',
          baseSize: 134217728,
          baseSha256: 'fbce4c4def0c7797f8dd238a3d7a5e48b4a7e3abd86890ac65f6321cef781bdb',
          patchPath: 'patches/p-reforged/v0-7-4-beta/reforged-v0.7.4-beta.xdelta',
          patchSize: 40352577,
          patchFormat: 'XDelta',
          patchSha256: '9591df515be7a1e90cde307fb28906ec34f8b6a16eddf7c32fbf4a4aa4c20ce2'
        }
      ]
    },
    {
      id: 'heartfelt-gold',
      type: 'hack',
      title: 'Pokémon Heartfelt Gold',
      tagline: 'HeartGold reconstruído com mapas novos, 1.000 Pokémon e Mega Evoluções.',
      developer: 'Trinsic64',
      version: 'v1.0.15',
      status: 'beta',
      statusLabel: 'Pública jogável',
      language: 'Inglês',
      updated: '13 nov 2026',
      cover: 'assets/catalog/covers/pokemon-heartfelt-gold.webp',
      shots: [
        'assets/catalog/shots/pokemon-heartfelt-gold/01.webp',
        'assets/catalog/shots/pokemon-heartfelt-gold/02.webp',
        'assets/catalog/shots/pokemon-heartfelt-gold/03.webp'
      ],
      description:
        'HeartGold expandido com novos locais, Johto e Kanto reconstruídos, eventos especiais para lendários e um catálogo de 1.000 Pokémon das gerações I a IX. Líderes, Elite Four e Campeão ganharam batalhas extras opcionais.',
      features: [
        'Catálogo de 1.000 Pokémon',
        'Johto, Kanto e cavernas com mapas reconstruídos',
        'Mega Evoluções, novos golpes e itens',
        'Duas versões: Tradicional e Zoomed-In'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-heartfelt-gold.html',
      editions: [
        {
          id: 'traditional',
          label: 'Versão Tradicional',
          baseName: 'Pokémon HeartGold (USA)',
          baseSize: 134217728,
          baseSha256: '65f02a56842b75aa92d775d56d657a56fe3fa993550b04dc20704ab82d760105',
          patchPath: 'patches/pokemon-heartfelt-gold/v1-0-15/Heartfelt-Gold-v1.0.15-Patch.xdelta',
          patchSize: 39597405,
          patchFormat: 'XDelta',
          patchSha256: 'e65592443c1cb82b636a567191953de290b65923ef9fa098af19c79b3915afcf'
        },
        {
          id: 'zoomed-in',
          label: 'Versão Zoomed-In',
          baseName: 'Pokémon HeartGold (USA)',
          baseSize: 134217728,
          baseSha256: '65f02a56842b75aa92d775d56d657a56fe3fa993550b04dc20704ab82d760105',
          patchPath: 'patches/pokemon-heartfelt-gold/v1-0-15/Heartfelt-Gold-v1.0.15-Patch-Zoomed-In.xdelta',
          patchSize: 39597405,
          patchFormat: 'XDelta',
          patchSha256: '895a7b8de1600a96a8583644d8bbb848cfb59efcd7374d14003a34633dcf3b96'
        }
      ]
    },
    {
      id: 'following-black-white-2',
      type: 'hack',
      title: 'Pokémon Following Black & White 2',
      tagline: 'O Pokémon principal caminha ao seu lado por toda Unova.',
      developer: 'Kai',
      version: 'v1.0.1',
      status: 'completa',
      statusLabel: 'Completa',
      language: 'Inglês',
      updated: '25 nov 2026',
      cover: 'assets/catalog/covers/pokemon-following-black-white-2.webp',
      shots: [
        'assets/catalog/shots/pokemon-following-black-white-2/01.webp',
        'assets/catalog/shots/pokemon-following-black-white-2/02.webp',
        'assets/catalog/shots/pokemon-following-black-white-2/03.webp'
      ],
      description:
        'Black 2 e White 2 com o Pokémon líder seguindo você pelo mapa, participando de cenas e ajudando a encontrar itens escondidos. A experiência original continua intacta, com ajustes opcionais de dificuldade, XP e shiny.',
      features: [
        'Pokémon principal seguindo você pelo mapa',
        'Fundos de batalha expressivos e cenários animados',
        'Experiência, limite de nível e shiny ajustáveis',
        'Revanches manuais e equipes do PWT no pós-jogo'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-following-black-white-2.html',
      editions: [
        {
          id: 'black-2',
          label: 'Following Black 2',
          baseName: 'Pokémon Black 2 (English, DSi Enhanced)',
          baseSize: 536870912,
          baseSha256: '2e6b2415354aa41471bc7617068dce059a59931bf5c4348a264f8043f297683a',
          patchPath: 'patches/pokemon-following-black-white-2/v1-0-1/Following-Black-2-v1.0.1.xdelta',
          patchSize: 45385881,
          patchFormat: 'XDelta',
          patchSha256: '21ac78ad0f86d0e09d54fe786314b5c08cc683e06840cbe352f18d44cf4a4c0f'
        },
        {
          id: 'white-2',
          label: 'Following White 2',
          baseName: 'Pokémon White 2 (English, DSi Enhanced)',
          baseSize: 536870912,
          baseSha256: '3e50aec3db401332175a5d2b5fe2a68ac1a05ec63995dba9d1506b1b51837446',
          patchPath: 'patches/pokemon-following-black-white-2/v1-0-1/Following-White-2-v1.0.1.xdelta',
          patchSize: 44730571,
          patchFormat: 'XDelta',
          patchSha256: 'a4e0091ae772bbd900405e575237fe9152675577ffd369e338c85b97d167c823'
        }
      ]
    },
    {
      id: 'timeless-diamond-spaceless-pearl',
      type: 'hack',
      title: 'Pokémon Timeless Diamond & Spaceless Pearl',
      tagline: 'Diamond e Pearl com o conteúdo de Platinum e ideias modernas.',
      developer: 'Aurum',
      version: 'v1.4.8',
      status: 'completa',
      statusLabel: 'Completa',
      language: 'Inglês',
      updated: '10 dez 2026',
      cover: 'assets/catalog/covers/pokemon-timeless-diamond-spaceless-pearl.webp',
      shots: [
        'assets/catalog/shots/pokemon-timeless-diamond-spaceless-pearl/01.webp',
        'assets/catalog/shots/pokemon-timeless-diamond-spaceless-pearl/02.webp',
        'assets/catalog/shots/pokemon-timeless-diamond-spaceless-pearl/03.webp'
      ],
      description:
        'Diamond e Pearl como se tivessem ganhado mais um ano de desenvolvimento: mesma arte e clima, mas com as ideias de Platinum e dos jogos modernos integradas à aventura original de Sinnoh.',
      features: [
        '242 Pokémon na Pokédex regional; 493 integrados',
        'Expansões de Platinum na história e evento Distortion',
        'Revanches diárias dos líderes, Elite Four e Cynthia',
        'Versões Complete e Faithful para Diamond e Pearl'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-timeless-diamond-spaceless-pearl.html',
      editions: [
        {
          id: 'timeless-diamond-complete',
          label: 'Timeless Diamond — Complete',
          baseName: 'Pokémon Diamond (USA) Rev. 5',
          baseSize: 67108864,
          baseSha256: 'e29bc6ebe431d7a6b238267b6b1521fec4a3bc14f2fa348798062f870c738454',
          patchPath: 'patches/pokemon-timeless-diamond-spaceless-pearl/v1-4-8/pokemon_timeless_diamond_complete_v1.4.8.xdelta',
          patchSize: 953664,
          patchFormat: 'XDelta',
          patchSha256: 'f4ab6eec8181efb6c7502de0095f5f5e5e78dcb232422801b0453cbf5c279330'
        },
        {
          id: 'timeless-diamond-faithful',
          label: 'Timeless Diamond — Faithful',
          baseName: 'Pokémon Diamond (USA) Rev. 5',
          baseSize: 67108864,
          baseSha256: 'e29bc6ebe431d7a6b238267b6b1521fec4a3bc14f2fa348798062f870c738454',
          patchPath: 'patches/pokemon-timeless-diamond-spaceless-pearl/v1-4-8/pokemon_timeless_diamond_faithful_v1.4.8.xdelta',
          patchSize: 952847,
          patchFormat: 'XDelta',
          patchSha256: '727c17197a801c9d002583a1c6396c84c9feae54b24d69ed793de8084eb57c86'
        },
        {
          id: 'spaceless-pearl-complete',
          label: 'Spaceless Pearl — Complete',
          baseName: 'Pokémon Pearl (USA) Rev. 5',
          baseSize: 67108864,
          baseSha256: '2dcc471033d1757ee572415f5773a77af67b350ad59e2aeb3fc28c1402c3a84c',
          patchPath: 'patches/pokemon-timeless-diamond-spaceless-pearl/v1-4-8/pokemon_spaceless_pearl_complete_v1.4.8.xdelta',
          patchSize: 953626,
          patchFormat: 'XDelta',
          patchSha256: '05f7b3969e099dfd0b880ecbefda5a2176b28d6b7af30b2a4db1c1e577e38783'
        },
        {
          id: 'spaceless-pearl-faithful',
          label: 'Spaceless Pearl — Faithful',
          baseName: 'Pokémon Pearl (USA) Rev. 5',
          baseSize: 67108864,
          baseSha256: '2dcc471033d1757ee572415f5773a77af67b350ad59e2aeb3fc28c1402c3a84c',
          patchPath: 'patches/pokemon-timeless-diamond-spaceless-pearl/v1-4-8/pokemon_spaceless_pearl_faithful_v1.4.8.xdelta',
          patchSize: 952819,
          patchFormat: 'XDelta',
          patchSha256: '1100ab6d033a53a6cb638003aa1cf6c0a0172c6773768c1f2da0f03db4b57c7a'
        }
      ]
    },
    {
      id: 'kindred-gold',
      type: 'hack',
      title: 'Pokémon Kindred Gold',
      tagline: 'HeartGold com novas histórias, 12 insígnias e o Kindred Link online.',
      developer: 'Kindred Gold',
      version: 'v1.1.6',
      status: 'beta',
      statusLabel: 'Pública jogável',
      language: 'Inglês',
      updated: '22 dez 2026',
      cover: 'assets/catalog/covers/pokemon-kindred-gold.webp',
      shots: [
        'assets/catalog/shots/pokemon-kindred-gold/01.webp',
        'assets/catalog/shots/pokemon-kindred-gold/02.webp',
        'assets/catalog/shots/pokemon-kindred-gold/03.webp'
      ],
      description:
        'HeartGold com novas histórias para personagens conhecidos, uma Equipe Rocket mais presente e progressão repensada. É possível explorar Kanto mais cedo e conquistar 12 insígnias antes de desafiar a Liga.',
      features: [
        'Kanto explorável mais cedo e 12 insígnias',
        'Mega Evoluções e Pokédex regionais reformuladas',
        'Kindred Link: trocas e batalhas online via Showdown',
        'Batalhas e eventos da Equipe Rocket repensados'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-kindred-gold.html',
      editions: [
        {
          id: 'english',
          label: 'Inglês — v1.1.6',
          baseName: 'Pokémon HeartGold Version (USA) Rev. 0',
          baseSize: 134217728,
          baseSha256: '65f02a56842b75aa92d775d56d657a56fe3fa993550b04dc20704ab82d760105',
          patchPath: 'patches/kindred-gold/v1-1-6/KindredGold-1.1.6_0_4un3.bps',
          patchSize: 26197219,
          patchFormat: 'BPS',
          patchSha256: '16dbeed022a1a72639c6517d343b42545dc4f9a0417f84762848d84170feadf9'
        }
      ]
    },
    {
      id: 'flucient-platinum',
      type: 'hack',
      title: 'Pokémon Flucient Platinum',
      tagline: 'Sinnoh com história inédita, 800+ batalhas e IA mais estratégica.',
      developer: 'Wib030 e MotElegy',
      version: 'v1.0.1',
      status: 'completa',
      statusLabel: 'Completa',
      language: 'Inglês',
      updated: 'dez 2026',
      cover: 'assets/catalog/covers/pokemon-flucient-platinum.webp',
      shots: [
        'assets/catalog/shots/pokemon-flucient-platinum/01.webp',
        'assets/catalog/shots/pokemon-flucient-platinum/02.webp',
        'assets/catalog/shots/pokemon-flucient-platinum/03.webp'
      ],
      description:
        'Uma releitura de Platinum com narrativa inteiramente nova, mais de 800 batalhas inéditas e treinadores reconstruídos para analisar dano, prever trocas e agir de forma estratégica em batalhas duplas. Contém humor adulto.',
      features: [
        'Nova história, diálogos e sprites renovados',
        'Mais de 800 batalhas e 50 horas de campanha',
        'IA reconstruída para batalhas em duplas',
        'Limites de nível opcionais; sem tipo Fairy'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-flucient-platinum.html',
      editions: [
        {
          id: 'english',
          label: 'Inglês — v1.0.1',
          baseName: 'Pokémon Platinum (USA, 3541 – XenoPhobia)',
          baseSize: 134217728,
          baseSha256: '67de86a1bc8e7eb6479dbbbd6e8f5edfc2fa160576a38e40e06d2180ed63b110',
          patchPath: 'patches/pokemon-flucient-platinum/v1-0-0/Flucient Platinum-1.0.1.xdelta',
          patchSize: 5946839,
          patchFormat: 'XDelta',
          patchSha256: 'd67e3cb0367604970c93bba302c2ab08f66b4db648e51b02938b8136056e4914'
        }
      ]
    },
    {
      id: 'hardlove-gold',
      type: 'hack',
      title: 'Pokémon Hardlove Gold',
      tagline: 'HeartGold como quebra-cabeça: 320 batalhas e recursos escassos.',
      developer: 'kumakuma1',
      version: 'v1.0.2',
      status: 'beta',
      statusLabel: 'Campanha jogável',
      language: 'Inglês',
      updated: 'dez 2026',
      cover: 'assets/catalog/covers/pokemon-hardlove-gold.webp',
      shots: [
        'assets/catalog/shots/pokemon-hardlove-gold/01.webp',
        'assets/catalog/shots/pokemon-hardlove-gold/02.webp',
        'assets/catalog/shots/pokemon-hardlove-gold/03.webp'
      ],
      description:
        'Uma versão de HeartGold focada em planejamento: recursos limitados, batalhas rigorosas e escolhas que mudam cada etapa de Johto. São 320 confrontos, incluindo 65 opcionais, com IA que leva dano e velocidade em conta.',
      features: [
        '320 batalhas, sendo 65 opcionais',
        'Progressão em nove etapas por Johto',
        'Recursos escassos e foco em estratégia',
        'Campanha de Johto disponível'
      ],
      postUrl: 'https://midias.heypikachu.com/2026/12/pokemon-hardlove-gold.html',
      editions: [
        {
          id: 'english',
          label: 'Inglês — v1.0.2',
          baseName: 'Pokémon HeartGold (USA)',
          baseSize: 134217728,
          baseSha256: '65f02a56842b75aa92d775d56d657a56fe3fa993550b04dc20704ab82d760105',
          patchPath: 'patches/pokemon-hardlove-gold/v1-0-2/HardloveGold_1.0.2.xdelta',
          patchSize: 33074096,
          patchFormat: 'XDelta',
          patchSha256: '6db9bf59aaaf0a80d0622f5b1d4111c87b822e732cb1778a599335eddcf0835a'
        }
      ]
    },
    {
      id: 'delve',
      type: 'homebrew',
      title: 'Delve',
      tagline: 'Roguelike de ação isométrico: desça masmorra adentro, sala por sala.',
      developer: 'Michal Pandyra (pandymic)',
      version: 'v2.5.1',
      status: 'homebrew',
      statusLabel: 'Homebrew livre',
      language: 'Inglês',
      updated: '2026',
      license: 'MIT',
      licenseUrl: 'games/Delve-LICENSE.txt',
      extraLicensesUrl: 'games/Delve-LICENSES.md',
      repoUrl: 'https://github.com/pandymic/delve-nds',
      romPath: 'games/delve.nds',
      romFile: 'delve-v2.5.1.nds',
      romSize: 2520064,
      cover: 'assets/catalog/covers/delve.svg',
      shots: [
        'assets/catalog/shots/delve/01.webp',
        'assets/catalog/shots/delve/02.webp',
        'assets/catalog/shots/delve/03.webp'
      ],
      description:
        'Um roguelike de ação com salas isométricas, quatro áreas, chefes, bênçãos e melhorias permanentes. Você escolhe uma de três recompensas após cada combate, abre caminho pelas portas e tenta descer o mais fundo que conseguir. Código e arte própria em licença MIT.',
      features: [
        'Masmorra procedural com quatro áreas e chefes',
        'Combate isométrico em tempo real com dash e magias',
        'Bênçãos, upgrades permanentes e progressão por run',
        'Roda direto no navegador, sem BIOS nem ROM base'
      ]
    },
    {
      id: 'monty-hall-ds',
      type: 'homebrew',
      title: 'The Monty Hall Problem DS',
      tagline: 'O clássico dilema das três portas vira jogo — e simulador — no DS.',
      developer: 'Rph (NotTheOnlyRph)',
      version: '2.0',
      status: 'homebrew',
      statusLabel: 'Homebrew livre',
      language: 'Inglês',
      updated: '2025',
      license: 'MIT',
      licenseUrl: 'games/MontyHallDS-LICENSE.txt',
      repoUrl: 'https://github.com/NotTheOnlyRph/MontyHallDS',
      romPath: 'games/monty-hall-ds.nds',
      romFile: 'MontyHallDS.nds',
      romSize: 859648,
      cover: 'assets/catalog/covers/monty-hall-ds.svg',
      description:
        'Escolha uma das três portas, veja o apresentador abrir uma porta vazia e decida se troca ou fica. Além do modo jogo, dá para rodar milhares de simulações e ver a probabilidade acontecendo na tela. Projeto original em licença MIT.',
      features: [
        'Modo jogo e modo simulação',
        'Interface em duas telas com controles simples',
        'Código aberto sob licença MIT',
        'Roda direto no navegador, sem BIOS nem ROM base'
      ]
    },
    {
      id: 'blimp-chicken',
      type: 'homebrew',
      title: 'Blimp Chicken DS',
      tagline: 'Pilote um dirigível, desvie de caças e destrua arranha-céus.',
      developer: 'My-name-is-TJ',
      version: '1.0',
      status: 'homebrew',
      statusLabel: 'Homebrew livre',
      language: 'Inglês',
      updated: '2026',
      license: 'CC0 1.0',
      licenseUrl: 'games/BlimpChicken-LICENSE.txt',
      repoUrl: 'https://github.com/My-name-is-TJ/blimp-chicken-ds',
      romPath: 'games/blimp-chicken.nds',
      romFile: 'BlimpChicken.nds',
      romSize: 1145856,
      cover: 'assets/catalog/covers/blimp-chicken.svg',
      description:
        'Arcade 3D de nave para Nintendo DS: pilotando um dirigível, você enfrenta caças e destrói prédios. Modelos, efeitos e sons são gerados por código no repositório, e o jogo foi liberado em domínio público (CC0 1.0).',
      features: [
        'Ação 3D com visual estilizado',
        'Modelos e sons procedurais',
        'Domínio público (CC0 1.0)',
        'Roda direto no navegador, sem BIOS'
      ]
    }
  ]
};

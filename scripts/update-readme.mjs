#!/usr/bin/env node
/**
 * ASTROVOX NG — Sincronizador Automático de README.md (Métricas, Módulos e Releases)
 *
 * Mantém o README.md automaticamente atualizado toda vez que o código muda
 * (via hook pre-commit do Git, npm run docs:sync, scripts/auto-version.mjs ou GitHub Actions).
 *
 * Uso:
 *   node scripts/update-readme.mjs
 *   node scripts/update-readme.mjs --release-version=1.2.0 --release-notes-file=RELEASE_CHANGELOG.md
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const README_PATH = path.join(ROOT, 'README.md');
const args = process.argv.slice(2);

function getArg(name, fallback = '') {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

function readText(relPath) {
  const abs = path.join(ROOT, relPath);
  return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '';
}

function readJson(relPath) {
  const raw = readText(relPath);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function runGit(cmd) {
  try {
    return execSync(`git ${cmd}`, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

function countMatches(text, regex) {
  const m = text.match(regex);
  return m ? m.length : 0;
}

function listTsFiles(relDir) {
  const abs = path.join(ROOT, relDir);
  if (!fs.existsSync(abs)) return [];
  return fs
    .readdirSync(abs)
    .filter((f) => /\.(ts|tsx|mjs|cjs)$/.test(f))
    .sort((a, b) => a.localeCompare(b));
}

function extractMetrics() {
  const pkg = readJson('package.json') || { version: '1.0.0' };
  const galaxySrc = readText('src/game/galaxy.ts');
  const typesSrc = readText('src/game/types.ts');
  const factionsSrc = readText('src/game/factions.ts');
  const economySrc = readText('src/game/economy.ts');
  const farmingSrc = readText('src/game/farming.ts');
  const weaponsSrc = readText('src/game/weapons.ts');
  const armorSrc = readText('src/game/armor.ts');
  const synergiesSrc = readText('src/game/synergies.ts');
  const blueprintsSrc = readText('src/game/blueprints.ts');

  const starMatch = galaxySrc.match(/export const GALAXY_STAR_COUNT\s*=\s*(\d+)/);
  const starCount = starMatch ? Number(starMatch[1]) : 1024;

  const maxPlanetsMatch = galaxySrc.match(/export const MAX_PLANETS_PER_STAR\s*=\s*(\d+)/);
  const maxPlanetsPerStar = maxPlanetsMatch ? Number(maxPlanetsMatch[1]) : 6;

  const blueprintCount = countMatches(blueprintsSrc, /^\s*id:\s*'[a-z0-9_]+',\n\s*name:/gm) || 20;

  const linksSectionMatch = synergiesSrc.match(/const links:\s*BubbleDependencyLink\[\]\s*=\s*\[([\s\S]*?)\n\s*\];/);
  const synergyLinkCount = linksSectionMatch
    ? countMatches(linksSectionMatch[1], /^\s*id:\s*'[a-z0-9_]+',/gm)
    : 11;

  // Count blocks in BlockId enum object (excluding AIR: 0)
  const blockSectionMatch = typesSrc.match(/export const BlockId\s*=\s*\{([\s\S]*?)\}\s*as const/);
  const blockCount = blockSectionMatch
    ? Math.max(0, countMatches(blockSectionMatch[1], /^\s*[A-Z0-9_]+\s*:\s*[1-9]\d*,/gm))
    : 32;

  // Count skill nodes & tech nodes
  const skillSectionMatch = typesSrc.match(/export const SKILL_TREE:\s*SkillNodeDef\[\]\s*=\s*\[([\s\S]*?)\n\];/);
  const skillCount = skillSectionMatch ? countMatches(skillSectionMatch[1], /\bid:\s*'[a-z0-9_]+'/g) : 12;

  const techSectionMatch = typesSrc.match(/export const TECH_TREE:\s*TechNodeDef\[\]\s*=\s*\[([\s\S]*?)\n\];/);
  const techCount = techSectionMatch ? countMatches(techSectionMatch[1], /\bid:\s*'tech_[a-z0-9_]+'/g) : 13;

  // Count recipes
  const recipeSectionMatch = typesSrc.match(/export const RECIPES:\s*CraftingRecipe\[\]\s*=\s*\[([\s\S]*?)\n\];/);
  const recipeCount = recipeSectionMatch ? countMatches(recipeSectionMatch[1], /^\s*id:\s*'[^']+'/gm) : 35;

  // Count factions & mission templates
  const humanFactionCount = countMatches(factionsSrc, /isHuman:\s*true/g) || 4;
  const missionCount = countMatches(factionsSrc, /\btypeIndex:\s*\d+/g) || 80;

  // Count economies & commodities
  const econCount = countMatches(economySrc, /\bloopName:\s*'Ciclo /g) || 7;
  const commodityCount = countMatches(economySrc, /\bid:\s*'com_[a-z0-9_]+'/g) || 21;

  // Count crops
  const cropCount = countMatches(farmingSrc, /\bseedId:\s*'seed_[a-z0-9_]+'/g) || 4;

  // Count weapon archetypes, manufacturers, elements, repairs
  const maxRepairsMatch = weaponsSrc.match(/export const MAX_WEAPON_REPAIRS\s*=\s*(\d+)/);
  const maxWeaponRepairs = maxRepairsMatch ? Number(maxRepairsMatch[1]) : 3;
  const weaponArchetypes = countMatches(weaponsSrc, /\bbarrelScale:\s*\[/g) || 6;
  const weaponManufacturers = countMatches(weaponsSrc, /\btagline:\s*'/g) || 6;
  const weaponElements = countMatches(weaponsSrc, /\beffectNote:\s*'/g) || 5;

  // Count armor sets & pieces
  const armorSets = countMatches(armorSrc, /\bsetBonusLabel:\s*'/g) || 4;
  const armorPieces = countMatches(armorSrc, /\bdefensePct:\s*\d+/g) || 16;

  const gameModules = listTsFiles('src/game');
  const uiComponents = listTsFiles('src/components');

  return {
    version: getArg('release-version', '').replace(/^v/i, '').trim() || pkg.version || '1.0.0',
    starCount,
    maxPlanetsPerStar,
    blockCount,
    skillCount,
    techCount,
    recipeCount,
    humanFactionCount,
    missionCount,
    econCount,
    commodityCount,
    cropCount,
    maxWeaponRepairs,
    weaponArchetypes,
    weaponManufacturers,
    weaponElements,
    armorSets,
    armorPieces,
    synergyLinkCount,
    blueprintCount,
    gameModules,
    uiComponents,
  };
}

function replaceSection(content, tagName, newInner) {
  const startMarker = `<!-- ${tagName}:START -->`;
  const endMarker = `<!-- ${tagName}:END -->`;
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    return content;
  }
  const before = content.slice(0, startIdx + startMarker.length);
  const after = content.slice(endIdx);
  return `${before}\n${newInner.trim()}\n${after}`;
}

function getSectionContent(content, tagName) {
  const startMarker = `<!-- ${tagName}:START -->`;
  const endMarker = `<!-- ${tagName}:END -->`;
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return '';
  return content.slice(startIdx + startMarker.length, endIdx).trim();
}

function todayIso() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buildBadgesBlock(m) {
  return [
    `![Feito com IA](https://img.shields.io/badge/desenvolvimento-Feito_com_aux%C3%ADlio_de_IA-06b6d4?style=for-the-badge)`,
    `![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-22c55e?style=for-the-badge)`,
    `![Versão](https://img.shields.io/badge/vers%C3%A3o-v${m.version}-38bdf8?style=for-the-badge)`,
    `![Estrelas](https://img.shields.io/badge/gal%C3%A1xia-${m.starCount}_estrelas-f59e0b?style=for-the-badge)`,
    `![Missões](https://img.shields.io/badge/miss%C3%B5es-${m.missionCount}_tipos-10b981?style=for-the-badge)`,
    `![Multiplayer](https://img.shields.io/badge/co--op-WebSocket_Online-a855f7?style=for-the-badge)`,
    `![Desktop](https://img.shields.io/badge/desktop-Linux_AppImage_%7C_.deb_%7C_Win_Setup_%26_Portable-64748b?style=for-the-badge)`,
  ].join(' ');
}

function buildStatsBlock(m) {
  const gitCommit = runGit('rev-parse --short HEAD');
  const gitBranch = runGit('rev-parse --abbrev-ref HEAD');
  const gitInfo = gitCommit
    ? `\`${gitBranch || 'main'}\` @ \`${gitCommit}\``
    : 'Sincronização local (sem histórico `.git` inicializado)';

  return [
    `> **Última sincronização automática:** ${todayIso()} · **Versão atual:** \`v${m.version}\` · **Referência Git:** ${gitInfo}`,
    '',
    '| Sistema / Conteúdo | Quantidade Atual no Código |',
    '| :--- | :--- |',
    `| **Estrelas Exploráveis** | **${m.starCount.toLocaleString('pt-BR')}** sistemas estelares (incluindo **Buracos Negros** com Túneis de Minhoca e até ${m.maxPlanetsPerStar} planetas por estrela) |`,
    `| **Facções & Diplomacia** | **${m.humanFactionCount}** facções humanas neutras + **1** facção Pirata hostil permanente |`,
    `| **Tipos de Missões** | **${m.missionCount}** contratos distintos (${Math.round(m.missionCount / Math.max(1, m.humanFactionCount))} por facção humana) |`,
    `| **Economia Galáctica (NMS)** | **${m.econCount}** economias em 2 ciclos fechados · **${m.commodityCount}** mercadorias comerciais |`,
    `| **Armas Procedurais** | **${m.weaponArchetypes}** arquétipos · **${m.weaponManufacturers}** fabricantes · **${m.weaponElements}** elementos · máx. **${m.maxWeaponRepairs}** consertos |`,
    `| **Armaduras & Blindagem** | **${m.armorSets}** conjuntos completos (**${m.armorPieces}** peças em 4 slots com bônus 4/4 e reparo) |`,
    `| **Blocos & Estruturas Voxel** | **${m.blockCount}** tipos de blocos (incluindo água, energia e peças de nave) |`,
    `| **Fazendinha (Stardew)** | **${m.cropCount}** culturas (rebrota e estrelas) · **4** estações · **4** animais 3D · Barris Artesanais & Caixa de Expedição |`,
    `| **Receitas de Fabricação** | **${m.recipeCount}** receitas (essenciais + Bancada de Fabricação) |`,
    `| **Blueprints de Fábrica** | **${m.blueprintCount}** projetos prontos (**5** por classe: Bases, HV, SV e CV) + Estúdio custom (\`N\`) |`,
    `| **Árvore de Progressão** | **${m.skillCount}** habilidades (3 ramos) · **${m.techCount}** nós de tecnologia |`,
    `| **Ecossistema de Bolhas** | **5** bolhas interdependentes · **${m.synergyLinkCount}** conexões vivas de sinergia e balanceamento (\`Y\`) |`,
    `| **Tutoriais em Missões** | **15** missões guiadas (**3** por bolha) com passo a passo, rastreador no HUD e recompensas (\`F1\`) |`,
    `| **Arquitetura do Código** | **${m.gameModules.length}** módulos de motor (\`src/game/\`) · **${m.uiComponents.length}** componentes UI (\`src/components/\`) |`,
  ].join('\n');
}

function buildModulesBlock(m) {
  const moduleDescriptions = {
    'armor.ts': 'Sistema de armaduras em 4 slots (Capacete, Peitoral, Perneiras, Botas), 4 conjuntos, bônus 4/4 e durabilidade',
    'audio.ts': 'Síntese procedural de efeitos sonoros (Web Audio API)',
    'blueprints.ts': `Catálogo de ${m.blueprintCount} Blueprints de fábrica (5 Bases, 5 HV, 5 SV e 5 CV) com metadados de classe`,
    'economy.ts': 'Economia galáctica estilo No Man’s Sky (7 economias, 2 ciclos, 21 mercadorias)',
    'engine.ts': 'Motor principal 3D Three.js, física, sobrevivência, combate, fazendinha, naves, energia e auto-save',
    'entities.ts': 'Modelos 3D de unidades de facção, piratas, animais da fazenda, céu com Buracos Negros relativísticos, drones, mechs e avatares remotos',
    'factions.ts': '4 facções humanas neutras, Piratas, tabela de reputação e 80 tipos de missões',
    'farming.ts': 'Fazendinha completa estilo Stardew Valley (4 estações, clima, 10 culturas com rebrota e qualidade, 4 animais 3D, barris artesanais e caixa de expedição)',
    'galaxy.ts': 'Gerador determinístico de 1.024 estrelas, Buracos Negros com Túneis de Minhoca, 7 setores, classes espectrais e planetas',
    'gamepad.ts': 'Leitura de controles Gamepad (Xbox, PlayStation, genéricos) com analógicos duplos, zona morta e voo 3D em X/Y/Z',
    'inventory.ts': 'Inventário de 36 slots (hotbar + mochila), stacks e baús de 27 slots',
    'music.ts': 'Trilha sonora sinfônica adaptativa inspirada em space opera (abertura, exploração, órbita e marcha de perigo)',
    'network.ts': 'Cliente WebSocket multiplayer (salas, blocos, chat e tripulação de naves)',
    'synergies.ts': `Arquitetura das 5 Bolhas Interdependentes, motor de sinergias ao vivo (${m.synergyLinkCount} conexões) e balanceamento centralizado`,
    'textures.ts': 'Geração procedural de texturas voxel e ícones 3D em canvas',
    'tutorials.ts': 'Jornada do Pioneiro: 15 missões tutoriais guiadas (3 por bolha), rastreio automático e recompensas iniciais',
    'types.ts': `Tipos centrais, ${m.blockCount} blocos, receitas, árvores de habilidades/tecnologias e presets`,
    'weapons.ts': 'Gerador procedural de armas estilo Borderlands, desgaste e sistema de 3 consertos',
    'world.ts': 'Geração de terreno voxel, biomas, física de água, cavernas, POIs e masmorras',
  };

  const lines = [
    '### Módulos do Motor (`src/game/`)',
    '',
    ...m.gameModules.map((file) => `- \`src/game/${file}\` — ${moduleDescriptions[file] || 'Módulo do motor de jogo'}`),
    '',
    '### Componentes de Interface (`src/components/`)',
    '',
    m.uiComponents.map((f) => `\`${f}\``).join(' · '),
  ];

  return lines.join('\n');
}

function buildReleaseEntry(tag, dateStr, changelogLines) {
  const version = tag.replace(/^v/i, '');
  const bullets =
    changelogLines.length > 0
      ? changelogLines.map((l) => (l.startsWith('- ') ? l : `- ${l}`))
      : [`- Atualização de versão para \`${tag}\`.`];

  return [
    `### ${tag} — ${dateStr}`,
    ...bullets,
    `- **Instaladores & Portáteis Desktop:** \`ASTROVOX-${tag}-linux-x86_64.AppImage\` · \`ASTROVOX-${tag}-debian13-amd64.deb\` · \`ASTROVOX-${tag}-ubuntu26.04-amd64.deb\` · \`ASTROVOX-${tag}-windows-x64-setup.exe\` · \`ASTROVOX-${tag}-windows-x64-portable.exe\``,
  ].join('\n');
}

function updateReleasesSection(existingReleasesMd, currentVersion) {
  const releaseVersionArg = getArg('release-version', '').replace(/^v/i, '').trim();
  const releaseNotesFile = getArg('release-notes-file', '');

  let updated = existingReleasesMd.trim();

  // 1. If called during an automated release (auto-version.mjs / GitHub Actions), prepend/update that release
  if (releaseVersionArg) {
    const tag = `v${releaseVersionArg}`;
    let notesLines = [];
    if (releaseNotesFile) {
      const notesAbs = path.resolve(ROOT, releaseNotesFile);
      if (fs.existsSync(notesAbs)) {
        notesLines = fs
          .readFileSync(notesAbs, 'utf8')
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
      }
    }
    const newEntry = buildReleaseEntry(tag, todayIso(), notesLines);
    const headingRegex = new RegExp(`###\\s+${tag.replace(/\./g, '\\.')}\\b[\\s\\S]*?(?=\\n###\\s+v\\d|$)`);

    if (headingRegex.test(updated)) {
      updated = updated.replace(headingRegex, newEntry);
    } else if (updated) {
      updated = `${newEntry}\n\n${updated}`;
    } else {
      updated = newEntry;
    }
    return updated;
  }

  // 2. Otherwise, check if Git has real tags v* that are not yet listed in README.md and prepend them
  const tagsRaw = runGit('tag --list "v*" --sort=-v:refname');
  const tags = tagsRaw
    .split('\n')
    .map((t) => t.trim())
    .filter((t) => /^v\d+\.\d+\.\d+$/.test(t));

  if (tags.length > 0) {
    const missingEntries = [];
    for (let i = 0; i < Math.min(tags.length, 20); i++) {
      const tag = tags[i];
      const existsRegex = new RegExp(`^###\\s+${tag.replace(/\./g, '\\.')}\\b`, 'm');
      if (existsRegex.test(updated)) continue;

      const prevTag = tags[i + 1] || '';
      const range = prevTag ? `${prevTag}..${tag}` : `${tag} -n 15`;
      const tagDate = runGit(`log -1 --format=%ad --date=short "${tag}"`) || todayIso();
      const rawCommits = runGit(`log ${range} --no-merges --pretty=format:"%h|%s"`);
      const commitLines = rawCommits
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [hash, ...rest] = line.split('|');
          const subject = rest.join('|').trim();
          return { hash, subject };
        })
        .filter((c) => c.subject && !/^chore\(release\):/i.test(c.subject))
        .slice(0, 12)
        .map((c) => `- ${c.subject} (\`${c.hash}\`)`);

      missingEntries.push(buildReleaseEntry(tag, tagDate, commitLines));
    }

    if (missingEntries.length > 0) {
      updated = updated ? `${missingEntries.join('\n\n')}\n\n${updated}` : missingEntries.join('\n\n');
    }
  }

  // 3. Also show unreleased commits since latest tag if any exist in Git
  const latestTag = tags[0] || '';
  const unreleasedRange = latestTag ? `${latestTag}..HEAD` : '-n 8';
  const unreleasedRaw = runGit(`log ${unreleasedRange} --no-merges --pretty=format:"%h|%s"`);
  const unreleasedLines = unreleasedRaw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [hash, ...rest] = line.split('|');
      return { hash, subject: rest.join('|').trim() };
    })
    .filter((c) => c.subject && !/^chore\(release\):/i.test(c.subject) && !/^docs\(readme\):/i.test(c.subject))
    .slice(0, 8)
    .map((c) => `- ${c.subject} (\`${c.hash}\`)`);

  // Replace or remove the optional "Próxima Release (Em Desenvolvimento)" block
  updated = updated.replace(/###\s+Próxima Release \(Em Desenvolvimento\)[\s\S]*?(?=\n###\s+v\d|$)/, '').trim();

  if (unreleasedLines.length > 0 && latestTag) {
    const devBlock = [
      `### Próxima Release (Em Desenvolvimento — após \`${latestTag}\`)`,
      ...unreleasedLines,
    ].join('\n');
    updated = updated ? `${devBlock}\n\n${updated}` : devBlock;
  }

  // Ensure at least currentVersion exists if README had empty section
  if (!updated) {
    updated = buildReleaseEntry(`v${currentVersion}`, todayIso(), [
      '- Lançamento completo com 1.024 estrelas, 4 facções humanas neutras + 80 missões, Piratas, economia galáctica NMS, armas procedurais, energia completa, água, plantações, naves andáveis e co-op.',
    ]);
  }

  return updated;
}

export function syncReadme() {
  if (!fs.existsSync(README_PATH)) {
    console.error('Erro: README.md não encontrado na raiz do projeto.');
    process.exit(1);
  }

  const metrics = extractMetrics();
  const original = fs.readFileSync(README_PATH, 'utf8');
  let next = original;

  next = replaceSection(next, 'AUTO-BADGES', buildBadgesBlock(metrics));
  next = replaceSection(next, 'AUTO-STATS', buildStatsBlock(metrics));
  next = replaceSection(next, 'AUTO-MODULES', buildModulesBlock(metrics));

  const currentReleases = getSectionContent(next, 'AUTO-RELEASES');
  const nextReleases = updateReleasesSection(currentReleases, metrics.version);
  next = replaceSection(next, 'AUTO-RELEASES', nextReleases);

  const changed = next !== original;
  if (changed) {
    fs.writeFileSync(README_PATH, next, 'utf8');
  }

  return {
    changed,
    version: metrics.version,
    metrics: {
      starCount: metrics.starCount,
      blockCount: metrics.blockCount,
      missionCount: metrics.missionCount,
      commodityCount: metrics.commodityCount,
      recipeCount: metrics.recipeCount,
      gameModulesCount: metrics.gameModules.length,
      uiComponentsCount: metrics.uiComponents.length,
    },
  };
}

// Execute when run directly as CLI
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  const result = syncReadme();
  console.log(JSON.stringify(result, null, 2));
}

#!/usr/bin/env node
/**
 * ASTROVOX NG — Versionamento Semântico Automático para Git
 *
 * Uso:
 *   node scripts/auto-version.mjs [--bump=auto|patch|minor|major] [--set=X.Y.Z] [--write] [--commit] [--dry-run] [--github-output] [--changelog-file=PATH]
 *
 * Regras automáticas (--bump=auto):
 *   - BREAKING CHANGE ou "!:" nos commits -> major (X+1.0.0)
 *   - "feat:" ou "feat(...):" nos commits -> minor (X.Y+1.0)
 *   - Demais commits (fix, chore, refactor, etc.) -> patch (X.Y.Z+1)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const args = process.argv.slice(2);

function getArg(name, fallback = '') {
  const prefix = `--${name}=`;
  const found = args.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length) : fallback;
}

const hasFlag = (name) => args.includes(`--${name}`);

const bumpMode = (getArg('bump', 'auto') || 'auto').toLowerCase();
const explicitVersion = getArg('set', '').replace(/^v/i, '').trim();
const shouldWrite = hasFlag('write') && !hasFlag('dry-run');
const shouldCommit = hasFlag('commit') && !hasFlag('dry-run');
const writeGithubOutput = hasFlag('github-output');
const changelogFile = getArg('changelog-file', '');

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

function parseSemver(v) {
  const m = String(v || '')
    .trim()
    .replace(/^v/i, '')
    .match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareSemver(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

function formatSemver(parts) {
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

function readJson(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) return null;
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function writeJson(relPath, obj) {
  const abs = path.join(ROOT, relPath);
  fs.writeFileSync(abs, `${JSON.stringify(obj, null, 2)}\n`, 'utf8');
}

// 1. Descobrir versão base entre última tag v* e package.json
const pkg = readJson('package.json');
if (!pkg) {
  console.error('Erro: package.json não encontrado na raiz do projeto.');
  process.exit(1);
}

const pkgSemver = parseSemver(pkg.version) || [1, 0, 0];
const tagsRaw = runGit('tag --list "v*" --sort=-v:refname');
const validTags = tagsRaw
  .split('\n')
  .map((t) => t.trim())
  .filter((t) => parseSemver(t) !== null);

const latestTag = validTags[0] || '';
const latestTagSemver = latestTag ? parseSemver(latestTag) : null;

let baseSemver = pkgSemver;
if (latestTagSemver && compareSemver(latestTagSemver, baseSemver) > 0) {
  baseSemver = latestTagSemver;
}

// 2. Ler commits desde a última tag para inferir bump e montar changelog
const logRange = latestTag ? `${latestTag}..HEAD` : '-n 30';
const logRaw = runGit(`log ${logRange} --no-merges --pretty=format:"%h%x1f%s%x1f%b%x1e"`);
const commits = logRaw
  .split('\x1e')
  .map((entry) => entry.trim())
  .filter(Boolean)
  .map((entry) => {
    const [hash = '', subject = '', body = ''] = entry.split('\x1f');
    return { hash: hash.trim(), subject: subject.trim(), body: body.trim() };
  })
  .filter((c) => c.subject && !/^chore\(release\):/i.test(c.subject));

function inferBumpType(commitList) {
  let bump = 'patch';
  for (const c of commitList) {
    if (
      /^[a-z]+(\([^)]+\))?!:/i.test(c.subject) ||
      /BREAKING[ -]CHANGE/i.test(c.body) ||
      /BREAKING[ -]CHANGE/i.test(c.subject)
    ) {
      return 'major';
    }
    if (/^feat(\([^)]+\))?:/i.test(c.subject)) {
      bump = 'minor';
    }
  }
  return bump;
}

// 3. Calcular próxima versão
let resolvedBump = bumpMode;
let nextSemver;

if (explicitVersion) {
  const parsed = parseSemver(explicitVersion);
  if (!parsed) {
    console.error(`Versão inválida informada em --set: "${explicitVersion}". Use o formato X.Y.Z.`);
    process.exit(1);
  }
  nextSemver = parsed;
  resolvedBump = 'explicit';
} else {
  if (resolvedBump === 'auto') {
    resolvedBump = inferBumpType(commits);
  }
  const [maj, min, pat] = baseSemver;
  if (resolvedBump === 'major') {
    nextSemver = [maj + 1, 0, 0];
  } else if (resolvedBump === 'minor') {
    nextSemver = [maj, min + 1, 0];
  } else if (resolvedBump === 'patch') {
    nextSemver = [maj, min, pat + 1];
  } else if (resolvedBump === 'none') {
    nextSemver = [maj, min, pat];
  } else {
    console.error(`Modo de bump inválido: "${resolvedBump}". Use auto, patch, minor, major ou none.`);
    process.exit(1);
  }
}

const nextVersion = formatSemver(nextSemver);
const nextTag = `v${nextVersion}`;

// 4. Montar changelog em Markdown
const changelogLines =
  commits.length > 0
    ? commits.slice(0, 40).map((c) => `- ${c.subject} (\`${c.hash}\`)`)
    : [`- Atualização automática de versão para ${nextTag}`];
const changelogMarkdown = changelogLines.join('\n');

// 5. Atualizar arquivos package.json e README.md se --write foi passado
const updatedFiles = [];
if (changelogFile) {
  fs.writeFileSync(path.resolve(ROOT, changelogFile), `${changelogMarkdown}\n`, 'utf8');
}

if (shouldWrite) {
  if (pkg.version !== nextVersion) {
    pkg.version = nextVersion;
    writeJson('package.json', pkg);
    updatedFiles.push('package.json');
  }
  const electronPkg = readJson('electron/package.json');
  if (electronPkg && electronPkg.version !== nextVersion) {
    electronPkg.version = nextVersion;
    writeJson('electron/package.json', electronPkg);
    updatedFiles.push('electron/package.json');
  }

  // Sincronizar README.md com a nova release, changelog e métricas atualizadas
  const readmeUpdater = path.join(ROOT, 'scripts', 'update-readme.mjs');
  if (fs.existsSync(readmeUpdater) && fs.existsSync(path.join(ROOT, 'README.md'))) {
    const tempNotesPath = changelogFile
      ? path.resolve(ROOT, changelogFile)
      : path.join(ROOT, '.tmp-release-notes.md');
    if (!changelogFile) {
      fs.writeFileSync(tempNotesPath, `${changelogMarkdown}\n`, 'utf8');
    }
    try {
      const beforeReadme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
      execSync(
        `node "${readmeUpdater}" --release-version="${nextVersion}" --release-notes-file="${tempNotesPath}"`,
        { cwd: ROOT, stdio: 'ignore' },
      );
      const afterReadme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
      if (afterReadme !== beforeReadme) {
        updatedFiles.push('README.md');
      }
    } finally {
      if (!changelogFile && fs.existsSync(tempNotesPath)) {
        fs.unlinkSync(tempNotesPath);
      }
    }
  }
}

// 6. Commit e tag opcionais para uso local (--commit)
if (shouldCommit) {
  if (updatedFiles.length > 0) {
    execSync(`git add ${updatedFiles.join(' ')}`, { cwd: ROOT, stdio: 'inherit' });
    execSync(`git commit -m "chore(release): ${nextTag} [skip ci]"`, { cwd: ROOT, stdio: 'inherit' });
  }
  const existingTag = runGit(`tag -l "${nextTag}"`);
  if (!existingTag) {
    execSync(`git tag -a "${nextTag}" -m "Release ${nextTag}"`, { cwd: ROOT, stdio: 'inherit' });
  }
}

// 7. Exportar variáveis para GitHub Actions se solicitado
if (writeGithubOutput && process.env.GITHUB_OUTPUT) {
  const out = [
    `version=${nextVersion}`,
    `tag=${nextTag}`,
    `previous_tag=${latestTag}`,
    `bump=${resolvedBump}`,
    `changelog<<EOF_CHANGELOG`,
    changelogMarkdown,
    `EOF_CHANGELOG`,
    '',
  ].join('\n');
  fs.appendFileSync(process.env.GITHUB_OUTPUT, out, 'utf8');
}

console.log(
  JSON.stringify(
    {
      previousVersion: formatSemver(baseSemver),
      previousTag: latestTag || null,
      bump: resolvedBump,
      version: nextVersion,
      tag: nextTag,
      updatedFiles,
      commitsCount: commits.length,
    },
    null,
    2
  )
);

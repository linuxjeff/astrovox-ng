#!/usr/bin/env node
/**
 * Configura o diretório .githooks como core.hooksPath do Git para que o README.md
 * seja sincronizado automaticamente a cada commit local.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const gitDir = path.join(ROOT, '.git');
const hookFile = path.join(ROOT, '.githooks', 'pre-commit');

if (fs.existsSync(hookFile)) {
  try {
    fs.chmodSync(hookFile, 0o755);
  } catch {
    // ignore on platforms without POSIX chmod
  }
}

if (!fs.existsSync(gitDir)) {
  console.log('Repositório .git não detectado ainda. Quando inicializar o Git, execute: npm run git:setup-hooks');
  process.exit(0);
}

try {
  execSync('git config core.hooksPath .githooks', { cwd: ROOT, stdio: 'inherit' });
  console.log('Hook Git configurado com sucesso (core.hooksPath = .githooks). O README.md será atualizado a cada commit.');
} catch (err) {
  console.error('Não foi possível configurar core.hooksPath:', err instanceof Error ? err.message : err);
  process.exit(1);
}

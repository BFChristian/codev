#!/usr/bin/env node
// codev · guardas de git (docs/diseno.md §4).
// Hook PreToolUse: lee por stdin el JSON de la llamada y, si el comando rompe una regla,
// sale con código 2 y explica por stderr qué hacer en su lugar. Ante cualquier duda, deja pasar.

import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, resolve } from 'node:path';

const PROTECTED = new Set(['main', 'master']);

const RULES = {
  pushProtected: 'no se hace push a una rama protegida (main o master). Trabajá en una rama <tipo>/<n>-<slug> y abrí un PR.',
  force: 'no se reescribe historia publicada: nada de push --force, -f ni --force-with-lease. Si la rama divergió, integrá los cambios y hacé un push normal.',
  commitProtected: 'no se commitea en una rama protegida (main o master). Creá la rama primero: git switch -c <tipo>/<n>-<slug>.',
  merge: 'el merge lo hace Christian. Dejá el PR listo para revisión y avisale.',
};

// Opciones globales de git que llevan el valor en la palabra siguiente.
const GIT_GLOBAL_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env']);
// Opciones de git push que llevan el valor en la palabra siguiente.
const PUSH_WITH_VALUE = new Set(['--repo', '-o', '--push-option', '--receive-pack', '--exec']);
// Opciones de gh que llevan el valor en la palabra siguiente.
const GH_WITH_VALUE = new Set(['-R', '--repo']);
// Comandos que solo envuelven a otro.
const WRAPPERS = new Set(['command', 'env', 'sudo', 'time', 'nohup', 'exec']);
const CD = new Set(['cd', 'chdir', 'pushd', 'set-location', 'sl']);

// Parte el comando en partes (por &&, ||, ;, |, &, paréntesis y saltos de línea) y cada parte
// en palabras, respetando comillas. Descarta las redirecciones (> archivo, 2>&1).
function splitCommands(input) {
  const segments = [];
  let words = [];
  let word = '';
  let inWord = false;
  let quote = null;
  let dropNext = false;

  const endWord = () => {
    if (!inWord) return;
    if (dropNext) dropNext = false;
    else words.push(word);
    word = '';
    inWord = false;
  };
  const endSegment = () => {
    endWord();
    if (words.length) segments.push(words);
    words = [];
    dropNext = false;
  };

  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    const next = input[i + 1];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === '\\' && quote === '"' && next === '"') { word += '"'; i++; }
      else word += c;
      continue;
    }
    if (c === "'" || c === '"') { quote = c; inWord = true; continue; }
    // Continuación de línea: \ en bash, ` en PowerShell.
    if ((c === '\\' || c === '`') && (next === '\n' || next === '\r')) {
      i++;
      if (input[i] === '\r' && input[i + 1] === '\n') i++;
      continue;
    }
    if (c === ' ' || c === '\t') { endWord(); continue; }
    if ('\n\r;&|()'.includes(c)) { endSegment(); continue; }
    if (c === '>' || c === '<') {
      if (inWord && /^\d+$/.test(word)) { word = ''; inWord = false; } else endWord();
      let j = i + 1;
      while (input[j] === '>' || input[j] === '<') j++;
      if (input[j] === '&') {
        j++;
        while (j < input.length && /[\d-]/.test(input[j])) j++;
      } else {
        dropNext = true;
      }
      i = j - 1;
      continue;
    }
    word += c;
    inWord = true;
  }
  endSegment();
  return segments;
}

function runGit(dir, args) {
  try {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).trim();
  } catch {
    return null;
  }
}

// Estado de cada repo que toca el comando: rama actual y si ya tiene commits. Se consulta a git
// solo cuando hace falta y se actualiza si la misma cadena cambia de rama o commitea.
class Repos {
  #cache = new Map();

  get(dir) {
    const key = resolve(dir);
    if (!this.#cache.has(key)) this.#cache.set(key, { dir: key, branch: undefined, hasCommits: undefined });
    return this.#cache.get(key);
  }

  branch(dir) {
    const repo = this.get(dir);
    if (repo.branch === undefined) repo.branch = runGit(repo.dir, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
    return repo.branch;
  }

  hasCommits(dir) {
    const repo = this.get(dir);
    if (repo.hasCommits === undefined) repo.hasCommits = runGit(repo.dir, ['rev-parse', '--verify', '--quiet', 'HEAD']) !== null;
    return repo.hasCommits;
  }

  isBranch(dir, name) {
    const repo = this.get(dir);
    if (runGit(repo.dir, ['show-ref', '--verify', '--quiet', `refs/heads/${name}`]) !== null) return true;
    return Boolean(runGit(repo.dir, ['for-each-ref', '--count=1', '--format=%(refname)', `refs/remotes/*/${name}`]));
  }
}

function toPath(cwd, target) {
  let path = target;
  if (path === '~' || path.startsWith('~/') || path.startsWith('~\\')) path = homedir() + path.slice(1);
  // Rutas de Git Bash en Windows: /d/Workspace → D:/Workspace.
  if (process.platform === 'win32') path = path.replace(/^\/([a-zA-Z])(?=\/|$)/, (_, drive) => `${drive.toUpperCase()}:`);
  return resolve(cwd, path);
}

function exeName(word) {
  return basename(word.replace(/\\/g, '/')).toLowerCase().replace(/\.exe$/, '');
}

function normalizeRef(ref) {
  return ref.replace(/^refs\/heads\//, '');
}

function checkPush(args, dir, repos) {
  const positionals = [];
  let force = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') { positionals.push(...args.slice(i + 1)); break; }
    if (PUSH_WITH_VALUE.has(arg)) { i++; continue; }
    if (arg === '--force' || arg.startsWith('--force-with-lease') || arg === '--force-if-includes') force = true;
    else if (/^-[a-zA-Z]+$/.test(arg) && arg.includes('f')) force = true;
    else if (!arg.startsWith('-')) positionals.push(arg);
  }
  const refspecs = positionals.slice(1);
  if (refspecs.some((spec) => spec.startsWith('+'))) force = true;
  if (force) return RULES.force;

  const current = () => repos.branch(dir);
  const destinations = refspecs.length === 0
    ? [current()]
    : refspecs.map((spec) => {
        const colon = spec.lastIndexOf(':');
        const dst = colon === -1 ? spec : spec.slice(colon + 1);
        return dst === 'HEAD' || dst === '@' ? current() : normalizeRef(dst);
      });
  return destinations.some((dst) => dst && PROTECTED.has(dst)) ? RULES.pushProtected : null;
}

function checkCommit(dir, repos) {
  const branch = repos.branch(dir);
  if (branch && PROTECTED.has(branch) && repos.hasCommits(dir)) return RULES.commitProtected;
  repos.get(dir).hasCommits = true;
  return null;
}

// Si la cadena cambia de rama (git switch, git checkout), lo registra para las partes siguientes.
function trackBranchChange(sub, args, dir, repos) {
  const positionals = [];
  let created = null;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') return;
    if (['-c', '-C', '--create', '--force-create', '-b', '-B', '--orphan'].includes(arg)) { created = args[i + 1]; i++; continue; }
    if (arg === '-' || !arg.startsWith('-')) positionals.push(arg);
  }
  let target = created;
  if (!target && positionals.length === 1) {
    const name = positionals[0];
    if (name === '-') target = runGit(repos.get(dir).dir, ['rev-parse', '--abbrev-ref', '@{-1}']);
    else if (sub === 'switch' || repos.isBranch(dir, name)) target = name;
  }
  if (target) repos.get(dir).branch = target;
}

function checkGit(args, cwd, repos) {
  let dir = cwd;
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '-C' && i + 1 < args.length) dir = toPath(dir, args[i + 1]);
    i += GIT_GLOBAL_WITH_VALUE.has(args[i]) ? 2 : 1;
  }
  const sub = args[i];
  const rest = args.slice(i + 1);
  if (sub === 'push') return checkPush(rest, dir, repos);
  if (sub === 'commit') return checkCommit(dir, repos);
  if (sub === 'switch' || sub === 'checkout') trackBranchChange(sub, rest, dir, repos);
  return null;
}

function checkGh(args) {
  const positionals = [];
  for (let i = 0; i < args.length; i++) {
    if (GH_WITH_VALUE.has(args[i])) { i++; continue; }
    if (!args[i].startsWith('-')) positionals.push(args[i]);
  }
  if (positionals[0] === 'pr' && positionals[1] === 'merge') return RULES.merge;
  if (positionals[0] === 'api') {
    if (positionals.slice(1).some((arg) => /(^|\/)pulls\/[^/]+\/merge\/?(\?.*)?$/.test(arg))) return RULES.merge;
    if (args.some((arg) => /\b(mergePullRequest|enablePullRequestAutoMerge)\b/.test(arg))) return RULES.merge;
  }
  return null;
}

// Devuelve { rule, part } con la primera regla que rompe el comando, o null si puede pasar.
function evaluate(command, cwd) {
  if (!/git|gh/i.test(command)) return null;
  const repos = new Repos();
  let dir = cwd;
  for (const words of splitCommands(command)) {
    let i = 0;
    while (i < words.length && (WRAPPERS.has(words[i]) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[i]))) i++;
    const exe = words[i] === undefined ? '' : exeName(words[i]);
    const args = words.slice(i + 1);
    let rule = null;
    if (CD.has(exe)) {
      const target = args.find((arg) => !arg.startsWith('-'));
      dir = target === undefined ? homedir() : toPath(dir, target);
    } else if (exe === 'git') {
      rule = checkGit(args, dir, repos);
    } else if (exe === 'gh') {
      rule = checkGh(args);
    }
    if (rule) return { rule, part: words.join(' ') };
  }
  return null;
}

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return;
  }
  const command = input?.tool_input?.command;
  if (typeof command !== 'string') return;
  const cwd = typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd();
  const result = evaluate(command, cwd);
  if (!result) return;
  process.stderr.write(`codev · guarda: ${result.rule}\nComando frenado: ${result.part}\n`);
  process.exitCode = 2;
}

main().catch(() => {
  process.exitCode = 0;
});

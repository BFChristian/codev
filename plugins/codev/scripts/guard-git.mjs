#!/usr/bin/env node
// codev · guardas de git (docs/diseno.md §4).
// Hook PreToolUse: lee por stdin el JSON de la llamada y, si el comando rompe una regla,
// sale con código 2 y explica por stderr qué hacer en su lugar. Si no entiende el comando, deja
// pasar; si falla el propio script, frena.

import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, resolve } from 'node:path';

const PROTECTED = new Set(['main', 'master']);

const RULES = {
  pushProtected: 'no se hace push a una rama protegida (main o master). Trabajá en una rama <tipo>/<n>-<slug> y abrí un PR.',
  force: 'no se reescribe historia publicada: nada de push --force, -f ni --force-with-lease. Si la rama divergió, integrá los cambios y hacé un push normal.',
  commitProtected: 'no se commitea en una rama protegida (main o master). Creá la rama primero: git switch -c <tipo>/<n>-<slug>.',
  noVerify: 'no se saltean los hooks de git: nada de --no-verify ni de cambiar core.hooksPath con -c. Si un hook falla, arreglá la causa.',
  hiddenPush: 'no se ve a qué rama va el push. Escribilo completo, sin xargs: git push origin <rama>.',
  agentGit: 'un subagente de codev no cambia la rama, el remoto ni la historia. Eso lo hace la sesión principal: terminá y contalo en tu respuesta.',
  agentReadOnly: 'este subagente es de solo lectura: con git y gh solo podés leer. Contá en tu respuesta lo que habría que cambiar.',
  agentGh: 'un subagente de codev solo lee con gh. Los issues, los comentarios y el PR los maneja la sesión principal: contalo en tu respuesta.',
  merge: 'el merge lo hace Christian. Dejá el PR listo para revisión y avisale.',
};

// Opciones globales de git que llevan el valor en la palabra siguiente.
const GIT_GLOBAL_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--super-prefix', '--config-env']);
// Opciones de git push que llevan el valor en la palabra siguiente.
const PUSH_WITH_VALUE = new Set(['--repo', '-o', '--push-option', '--receive-pack', '--exec']);
// Opciones de gh que llevan el valor en la palabra siguiente.
const GH_WITH_VALUE = new Set(['-R', '--repo']);
// Opciones cortas de git commit que llevan valor: lo que sigue en la misma palabra no son flags.
const COMMIT_WITH_VALUE = new Set(['m', 'F', 'C', 'c', 't']);
// Comandos que solo envuelven a otro: sus opciones con valor y cuántos argumentos propios llevan.
const WRAPPERS = new Map([
  ['command', {}],
  ['env', { values: ['-u', '--unset', '-C', '--chdir'] }],
  ['sudo', { values: ['-u', '-g', '-h', '-p', '-C', '-D', '-r', '-t', '-T', '-U', '--user', '--group'] }],
  ['time', { values: ['-f', '-o'] }],
  ['nohup', {}],
  ['exec', { values: ['-a'] }],
  ['timeout', { values: ['-s', '-k', '--signal', '--kill-after'], own: 1 }],
  ['nice', { values: ['-n'] }],
  ['setsid', {}],
  ['stdbuf', { values: ['-i', '-o', '-e'] }],
  ['xargs', { values: ['-I', '-n', '-P', '-L', '-d', '-a', '-s', '-E'] }],
]);
// Palabras del shell que van delante de un comando.
const KEYWORDS = new Set(['if', 'then', 'elif', 'else', 'while', 'until', 'do', '!', '{', '}']);
const POSIX_SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
const POWERSHELLS = new Set(['pwsh', 'powershell']);
const EVAL = new Set(['eval', 'iex', 'invoke-expression']);
const CD = new Set(['cd', 'chdir', 'pushd', 'set-location', 'sl']);

// Subagentes de codev (agent_type del hook): con git y gh leen, y el dev además commitea.
const READ_ONLY_AGENTS = new Set(['codev:planner', 'codev:reviewer', 'codev:tester']);
const AGENTS = new Set([...READ_ONLY_AGENTS, 'codev:dev']);
const DEV_GIT = new Set(['add', 'commit', 'mv', 'rm']);
const READ_GIT = new Set([
  'annotate', 'blame', 'cat-file', 'check-attr', 'check-ignore', 'count-objects', 'describe', 'diff', 'diff-tree', 'for-each-ref',
  'grep', 'help', 'log', 'ls-files', 'ls-remote', 'ls-tree', 'merge-base', 'name-rev', 'rev-list', 'rev-parse', 'shortlog', 'show',
  'show-ref', 'status', 'version', 'whatchanged',
]);
// Comandos de git que leen o escriben según cómo se llamen: las formas que solo leen.
const READ_FORMS = new Map([
  ['branch', (args) => args.every((arg) => /^(-[arvl]+|--(all|remotes|list|show-current|verbose|contains|no-contains|merged|no-merged|points-at|sort|format|column|no-column|no-color)(=.*)?)$/.test(arg) || !arg.startsWith('-'))
    && (args.every((arg) => arg.startsWith('-')) || args.some((arg) => /^(-[arv]*l[arv]*|--(list|contains|no-contains|merged|no-merged|points-at))(=|$)/.test(arg)))],
  ['tag', (args) => args.length === 0 || /^(-l|--list)$/.test(args[0])],
  ['remote', (args) => args.length === 0 || ['-v', '--verbose', 'show', 'get-url'].includes(args[0])],
  ['config', (args) => /^(--get|--get-all|--get-regexp|--list|-l|get|list)$/.test(args[0] ?? '')],
  ['stash', (args) => ['list', 'show'].includes(args[0])],
  ['worktree', (args) => args[0] === 'list'],
]);
const READ_GH = new Map([
  ['issue', ['view', 'list', 'status']],
  ['pr', ['view', 'list', 'diff', 'checks', 'status']],
  ['repo', ['view', 'list']],
  ['run', ['view', 'list', 'watch']],
  ['workflow', ['view', 'list']],
  ['release', ['view', 'list']],
  ['label', ['list']],
  ['auth', ['status']],
]);

// Parte el comando en partes (por &&, ||, ;, |, &, paréntesis y saltos de línea) y cada parte en
// palabras, respetando comillas. Descarta las redirecciones y los comentarios. El cuerpo de un
// heredoc o de un here-string de PowerShell es texto, no comandos: queda en `stdin` de su parte.
// Lo que va dentro de $(…) o de `…` sí se ejecuta, también entre comillas dobles: sale como partes.
class Parser {
  #input;
  #powershell;
  #pos = 0;
  #segments = [];

  constructor(input, powershell) {
    this.#input = input;
    this.#powershell = powershell;
  }

  parse() {
    this.#commands(false);
    return this.#segments;
  }

  // Texto donde solo se ejecutan las sustituciones: el cuerpo de un heredoc sin comillas.
  parseText() {
    this.#interpolated(null);
    return this.#segments;
  }

  // Lee comandos hasta el final o, dentro de $(…), hasta el paréntesis que lo cierra.
  #commands(insideSubstitution) {
    const input = this.#input;
    let segment = { words: [], stdin: null };
    let word = null;
    let dropNext = false;
    let depth = 0;
    let heredocs = [];

    const add = (text) => { word = (word ?? '') + text; };
    const endWord = () => {
      if (word === null) return;
      if (dropNext) dropNext = false;
      else segment.words.push(word);
      word = null;
    };
    const endSegment = () => {
      endWord();
      if (segment.words.length) this.#segments.push(segment);
      segment = { words: [], stdin: null };
      dropNext = false;
    };

    while (this.#pos < input.length) {
      const c = input[this.#pos];
      const next = input[this.#pos + 1];

      if (c === '@' && this.#powershell && word === null) {
        const text = this.#hereString();
        if (text !== null) { add(text); continue; }
      }
      if (c === "'") {
        const end = input.indexOf("'", this.#pos + 1);
        add(input.slice(this.#pos + 1, end === -1 ? undefined : end));
        this.#pos = end === -1 ? input.length : end + 1;
        continue;
      }
      if (c === '"') { this.#pos++; add(this.#interpolated('"')); continue; }
      if (c === '$' && next === '(') { add(this.#substitution()); continue; }
      if (c === '`' && !this.#powershell) { add(this.#backticks()); continue; }
      // Escape: \ en bash, ` en PowerShell. Delante de un salto de línea, la línea continúa.
      if (c === (this.#powershell ? '`' : '\\')) {
        const lineBreak = /^\r?\n|^\r/.exec(input.slice(this.#pos + 1, this.#pos + 3));
        if (lineBreak) { this.#pos += 1 + lineBreak[0].length; continue; }
        if (next !== undefined && ' "\'`$;&|()\\#'.includes(next)) { add(next); this.#pos += 2; continue; }
      }
      if (c === '#' && word === null) {
        while (this.#pos < input.length && !'\r\n'.includes(input[this.#pos])) this.#pos++;
        continue;
      }
      if (c === ' ' || c === '\t') { endWord(); this.#pos++; continue; }
      if (c === ')' && insideSubstitution && depth === 0) { this.#pos++; break; }
      if (this.#powershell && ((c === '{' && word === null) || (c === '}' && !word?.includes('{')))) {
        endSegment();
        this.#pos++;
        continue;
      }
      if ('\n\r;&|()'.includes(c)) {
        if (c === '(') depth++;
        if (c === ')') depth--;
        endSegment();
        this.#pos++;
        if (c === '\n') {
          for (const heredoc of heredocs) this.#heredocBody(heredoc);
          heredocs = [];
        }
        continue;
      }
      if (c === '>' || c === '<') {
        if (word !== null && /^\d+$/.test(word)) word = null;
        else endWord();
        const heredoc = this.#powershell ? null : /^<<(-?)[ \t]*(?:'([^'\n]+)'|"([^"\n]+)"|(\\?)([^\s;&|<>()'"]+))/.exec(input.slice(this.#pos, this.#pos + 200));
        if (heredoc) {
          const [text, dash, single, double, escaped, bare] = heredoc;
          heredocs.push({ segment, delimiter: single ?? double ?? bare, tabs: dash === '-', literal: bare === undefined || escaped !== '' });
          this.#pos += text.length;
          continue;
        }
        while (input[this.#pos] === '>' || input[this.#pos] === '<') this.#pos++;
        if (input[this.#pos] === '&') {
          this.#pos++;
          while (this.#pos < input.length && /[\d-]/.test(input[this.#pos])) this.#pos++;
        } else {
          dropNext = true;
        }
        continue;
      }
      add(c);
      this.#pos++;
    }
    endSegment();
  }

  // Lee texto con sustituciones hasta la comilla que lo cierra, o hasta el final si es null.
  #interpolated(quote) {
    const input = this.#input;
    let text = '';
    while (this.#pos < input.length) {
      const c = input[this.#pos];
      const next = input[this.#pos + 1];
      if (c === quote) { this.#pos++; break; }
      if (c === (this.#powershell ? '`' : '\\') && next !== undefined && '"\\$`'.includes(next)) { text += next; this.#pos += 2; continue; }
      if (c === '$' && next === '(') { text += this.#substitution(); continue; }
      if (c === '`' && !this.#powershell) { text += this.#backticks(); continue; }
      text += c;
      this.#pos++;
    }
    return text;
  }

  // $(…): sus comandos salen como partes. En la palabra queda la marca $(), de valor desconocido.
  #substitution() {
    this.#pos += 2;
    this.#commands(true);
    return '$()';
  }

  #backticks() {
    let body = '';
    this.#pos++;
    while (this.#pos < this.#input.length && this.#input[this.#pos] !== '`') {
      if (this.#input[this.#pos] === '\\' && '`\\$'.includes(this.#input[this.#pos + 1])) this.#pos++;
      body += this.#input[this.#pos] ?? '';
      this.#pos++;
    }
    this.#pos++;
    this.#segments.push(...new Parser(body, false).parse());
    return '$()';
  }

  // Si el delimitador no aparece no era un heredoc (por ejemplo, 1<<2): no saltea nada.
  #heredocBody({ segment, delimiter, tabs, literal }) {
    const lines = this.#input.slice(this.#pos).split('\n');
    const end = lines.findIndex((line) => (tabs ? line.replace(/^\t+/, '') : line).replace(/\r$/, '') === delimiter);
    if (end === -1) return;
    const body = lines.slice(0, end).join('\n');
    this.#pos = Math.min(this.#input.length, this.#pos + lines.slice(0, end + 1).join('\n').length);
    segment.stdin = body;
    if (!literal) this.#segments.push(...new Parser(body, false).parseText());
  }

  // @'…'@ y @"…"@ de PowerShell: el texto termina en una línea que empieza con el cierre.
  #hereString() {
    const open = /^@(['"])[ \t]*\r?\n/.exec(this.#input.slice(this.#pos, this.#pos + 200));
    if (!open) return null;
    const start = this.#pos + open[0].length;
    const close = this.#input.indexOf(`\n${open[1]}@`, start - 1);
    if (close === -1) return null;
    const body = this.#input.slice(start, Math.max(start, close));
    this.#pos = close + 3;
    if (open[1] === '"') this.#segments.push(...new Parser(body, true).parseText());
    return body;
  }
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
  // Con una variable o una sustitución no se sabe la carpeta: sigue en la actual.
  if (target.includes('$')) return cwd;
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

function checkPush(args, dir, repos, viaXargs) {
  const positionals = [];
  let force = false;
  let everyBranch = false;
  let noVerify = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') { positionals.push(...args.slice(i + 1)); break; }
    if (PUSH_WITH_VALUE.has(arg)) { i++; continue; }
    if (/^--no-veri/.test(arg)) noVerify = true;
    else if (['--all', '--branches', '--mirror'].includes(arg)) everyBranch = true;
    else if (arg === '--force' || arg.startsWith('--force-with-lease') || arg === '--force-if-includes') force = true;
    else if (/^-[a-zA-Z]+$/.test(arg) && arg.includes('f')) force = true;
    else if (!arg.startsWith('-')) positionals.push(arg);
  }
  const refspecs = positionals.slice(1);
  if (refspecs.some((spec) => spec.startsWith('+'))) force = true;
  if (force) return RULES.force;
  if (everyBranch) return RULES.pushProtected;
  if (noVerify) return RULES.noVerify;

  const current = () => repos.branch(dir);
  const destinations = refspecs.length === 0
    ? [current()]
    : refspecs.map((spec) => {
        const colon = spec.lastIndexOf(':');
        const dst = colon === -1 ? spec : spec.slice(colon + 1);
        return dst === 'HEAD' || dst === '@' ? current() : normalizeRef(dst);
      });
  if (destinations.some((dst) => dst && PROTECTED.has(dst))) return RULES.pushProtected;
  return viaXargs ? RULES.hiddenPush : null;
}

function skipsCommitHooks(args) {
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') return false;
    if (/^--no-veri/.test(arg)) return true;
    if (arg === '--message' || arg === '--file') { i++; continue; }
    if (!/^-[a-zA-Z]/.test(arg)) continue;
    for (let j = 1; j < arg.length; j++) {
      if (arg[j] === 'n') return true;
      // -u y -S llevan el valor pegado.
      if (arg[j] === 'u' || arg[j] === 'S') break;
      if (COMMIT_WITH_VALUE.has(arg[j])) {
        if (j === arg.length - 1) i++;
        break;
      }
    }
  }
  return false;
}

function checkCommit(args, dir, repos) {
  if (skipsCommitHooks(args)) return RULES.noVerify;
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

// Lo que puede hacer con git un subagente de codev. null si puede, o si no es uno.
function checkAgentGit(agent, sub, args) {
  if (!AGENTS.has(agent) || sub === undefined || READ_GIT.has(sub) || READ_FORMS.get(sub)?.(args)) return null;
  if (READ_ONLY_AGENTS.has(agent)) return RULES.agentReadOnly;
  return DEV_GIT.has(sub) && !(sub === 'commit' && args.includes('--amend')) ? null : RULES.agentGit;
}

function checkAgentGh(agent, args, positionals) {
  if (!AGENTS.has(agent) || positionals.length === 0) return null;
  const [group, action] = positionals;
  const reads = group === 'api' ? apiMethod(args) === 'GET' : ['search', 'status', 'help', 'version'].includes(group) || READ_GH.get(group)?.includes(action);
  return reads ? null : RULES.agentGh;
}

function checkGit(args, cwd, repos, viaXargs, agent) {
  let dir = cwd;
  let hooksPath = false;
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    if (args[i] === '-C' && i + 1 < args.length) dir = toPath(dir, args[i + 1]);
    if (args[i] === '-c' && /^core\.hookspath(=|$)/i.test(args[i + 1] ?? '')) hooksPath = true;
    i += GIT_GLOBAL_WITH_VALUE.has(args[i]) ? 2 : 1;
  }
  const sub = args[i];
  const rest = args.slice(i + 1);
  const agentRule = checkAgentGit(agent, sub, rest);
  if (agentRule) return agentRule;
  if (hooksPath && (sub === 'push' || sub === 'commit')) return RULES.noVerify;
  if (sub === 'push') return checkPush(rest, dir, repos, viaXargs);
  if (sub === 'commit') return checkCommit(rest, dir, repos);
  if (sub === 'switch' || sub === 'checkout') trackBranchChange(sub, rest, dir, repos);
  return null;
}

// Método de gh api: el que se pide o, si no, POST cuando lleva campos y GET cuando no.
function apiMethod(args) {
  let method = null;
  let hasFields = false;
  for (let i = 0; i < args.length; i++) {
    const explicit = /^(?:-X|--method)=?(.*)$/.exec(args[i]);
    if (explicit) method = explicit[1] || args[i + 1];
    else if (/^(-f|-F|--field|--raw-field|--input)/.test(args[i])) hasFields = true;
  }
  return (method ?? (hasFields ? 'POST' : 'GET')).toUpperCase();
}

function checkGh(args, agent) {
  const positionals = [];
  for (let i = 0; i < args.length; i++) {
    if (GH_WITH_VALUE.has(args[i])) { i++; continue; }
    if (!args[i].startsWith('-')) positionals.push(args[i]);
  }
  if (positionals[0] === 'pr' && positionals[1] === 'merge') return RULES.merge;
  if (positionals[0] === 'api') {
    if (positionals.slice(1).some((arg) => /(^|\/)pulls\/[^/]+\/merge\/?(\?.*)?$/.test(arg))) return RULES.merge;
    if (apiMethod(args) !== 'GET' && positionals.slice(1).some((arg) => /(^|\/)git\/refs\/heads\/(main|master)\/?$/.test(arg))) return RULES.pushProtected;
    if (args.some((arg) => /\b(mergePullRequest|enablePullRequestAutoMerge)\b/.test(arg))) return RULES.merge;
  }
  return checkAgentGh(agent, args, positionals);
}

// Saca lo que va delante del comando: palabras del shell, variables y comandos que envuelven a otro.
function unwrap(words) {
  let i = 0;
  let viaXargs = false;
  while (i < words.length) {
    if (KEYWORDS.has(words[i]) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(words[i])) { i++; continue; }
    const name = exeName(words[i]);
    const wrapper = WRAPPERS.get(name);
    if (!wrapper) break;
    if (name === 'xargs') viaXargs = true;
    i++;
    while (i < words.length && words[i].startsWith('-')) i += wrapper.values?.includes(words[i]) ? 2 : 1;
    i += wrapper.own ?? 0;
  }
  return { exe: words[i] === undefined ? '' : exeName(words[i]), args: words.slice(i + 1), viaXargs };
}

// Si el comando corre otro que recibe como texto (bash -c, eval, un heredoc a bash), lo devuelve.
function innerCommand(exe, args, stdin) {
  if (EVAL.has(exe)) return { command: args.join(' '), powershell: exe !== 'eval' };
  if (POSIX_SHELLS.has(exe)) {
    const at = args.findIndex((arg) => /^-[a-zA-Z]*c$/.test(arg));
    if (at !== -1) return { command: args[at + 1] ?? '', powershell: false };
    return stdin === null ? null : { command: stdin, powershell: false };
  }
  if (POWERSHELLS.has(exe)) {
    const at = args.findIndex((arg) => /^-c(ommand)?$/i.test(arg));
    return at === -1 ? null : { command: args.slice(at + 1).join(' '), powershell: true };
  }
  if (exe === 'cmd') {
    const at = args.findIndex((arg) => /^\/{1,2}c$/i.test(arg));
    return at === -1 ? null : { command: args.slice(at + 1).join(' '), powershell: false };
  }
  return null;
}

// Devuelve { rule, part } con la primera regla que rompe el comando, o null si puede pasar.
function evaluate(command, cwd, powershell, agent, repos = new Repos()) {
  if (!/git|gh/i.test(command)) return null;
  let dir = cwd;
  for (const { words, stdin } of new Parser(command, powershell).parse()) {
    const { exe, args, viaXargs } = unwrap(words);
    const inner = innerCommand(exe, args, stdin);
    if (inner) {
      const result = evaluate(inner.command, dir, inner.powershell, agent, repos);
      if (result) return result;
      continue;
    }
    let rule = null;
    if (CD.has(exe)) {
      const target = args.find((arg) => !arg.startsWith('-'));
      dir = target === undefined ? homedir() : toPath(dir, target);
    } else if (exe === 'git') {
      rule = checkGit(args, dir, repos, viaXargs, agent);
    } else if (exe === 'gh') {
      rule = checkGh(args, agent);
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
  const result = evaluate(command, cwd, input.tool_name === 'PowerShell', input.agent_type);
  if (!result) return;
  process.stderr.write(`codev · guarda: ${result.rule}\nComando frenado: ${result.part}\n`);
  process.exitCode = 2;
}

// Si falla la guarda no se sabe si el comando es seguro: frena.
main().catch((error) => {
  process.stderr.write(`codev · guarda: falló el script (${error?.message ?? error}), así que el comando no se corrió. Avisale a Christian: es un error de codev.\n`);
  process.exitCode = 2;
});

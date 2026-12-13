// Tests de las guardas: un bloque por fila de la tabla de docs/diseno.md §4,
// más los casos que agrega la implementación.

import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../plugins/codev/scripts/guard-git.mjs', import.meta.url));
const tempDirs = [];

after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function git(dir, ...args) {
  execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
}

// Crea un repo temporal en `main`. Con commits: true, hace un primer commit.
// Con branch, termina parado en esa rama.
function makeRepo({ commits = true, branch } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'codev-guard-'));
  tempDirs.push(dir);
  git(dir, 'init', '--quiet', '--initial-branch=main');
  git(dir, 'config', 'user.name', 'codev-test');
  git(dir, 'config', 'user.email', 'codev-test@example.invalid');
  git(dir, 'config', 'commit.gpgsign', 'false');
  if (commits) {
    writeFileSync(join(dir, 'README.md'), 'test\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '--quiet', '-m', 'inicial');
  }
  if (branch) git(dir, 'switch', '--quiet', '-c', branch);
  return dir;
}

function runRaw(input) {
  return spawnSync(process.execPath, [SCRIPT], { input, encoding: 'utf8' });
}

function run(command, cwd) {
  return runRaw(JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd }));
}

function assertBlocked(command, cwd, message) {
  const result = run(command, cwd);
  assert.equal(result.status, 2, `debería frenar: ${command}\nstderr: ${result.stderr}`);
  if (message) assert.match(result.stderr, message);
  return result;
}

function assertAllowed(command, cwd) {
  const result = run(command, cwd);
  assert.equal(result.status, 0, `debería dejar pasar: ${command}\nstderr: ${result.stderr}`);
  assert.equal(result.stderr, '');
}

const onMain = makeRepo();
const onFeature = makeRepo({ branch: 'feat/1-esqueleto' });
const empty = makeRepo({ commits: false });

const TO_PR = /Trabajá en una rama <tipo>\/<n>-<slug> y abrí un PR/;
const NO_REWRITE = /no se reescribe historia publicada/;
const CREATE_BRANCH = /Creá la rama primero/;
const MERGE = /el merge lo hace Christian/;

describe('§4 · push a una rama protegida', () => {
  for (const command of ['git push origin main', 'git push origin HEAD:main', 'git push -u origin main']) {
    test(`frena «${command}» desde otra rama`, () => assertBlocked(command, onFeature, TO_PR));
  }

  test('también frena master y refs/heads/main', () => {
    assertBlocked('git push origin master', onFeature, TO_PR);
    assertBlocked('git push origin HEAD:refs/heads/main', onFeature, TO_PR);
  });
});

describe('§4 · push sin destino estando en main', () => {
  for (const command of ['git push', 'git push origin HEAD']) {
    test(`frena «${command}» en main`, () => assertBlocked(command, onMain, TO_PR));
  }
});

describe('§4 · force push en cualquier rama', () => {
  for (const command of [
    'git push --force',
    'git push -f origin feat/1-esqueleto',
    'git push --force-with-lease origin feat/1-esqueleto',
    'git push --force-with-lease=feat/1-esqueleto origin feat/1-esqueleto',
  ]) {
    test(`frena «${command}»`, () => assertBlocked(command, onFeature, NO_REWRITE));
  }

  test('cuenta como force los flags juntos y el refspec con +', () => {
    assertBlocked('git push -uf origin feat/1-esqueleto', onFeature, NO_REWRITE);
    assertBlocked('git push origin +feat/1-esqueleto', onFeature, NO_REWRITE);
  });
});

describe('§4 · commit en main', () => {
  test('frena «git commit» en main si el repo ya tiene commits', () => {
    assertBlocked('git commit -m "cambio"', onMain, CREATE_BRANCH);
  });

  test('frena «git -C <repo> commit» apuntando a un repo en main', () => {
    assertBlocked(`git -C "${onMain}" commit -m cambio`, onFeature, CREATE_BRANCH);
  });
});

describe('§4 · merge de PR', () => {
  for (const command of [
    'gh pr merge 12 --squash',
    'gh pr merge --auto --squash',
    'gh api repos/BFChristian/codev/pulls/12/merge -X PUT',
    'gh api -X PUT /repos/BFChristian/codev/pulls/12/merge',
  ]) {
    test(`frena «${command}»`, () => assertBlocked(command, onFeature, MERGE));
  }

  test('frena gh llamado por ruta, como desde PowerShell', () => {
    assertBlocked('& "C:\\Program Files\\GitHub CLI\\gh.exe" pr merge 12', onFeature, MERGE);
  });

  test('frena la mutación de GraphQL que mergea', () => {
    assertBlocked('gh api graphql -f query=\'mutation { mergePullRequest(input: {pullRequestId: "X"}) { clientMutationId } }\'', onFeature, MERGE);
  });
});

describe('§4 · deja pasar', () => {
  test('«git push -u origin feat/1-esqueleto»', () => assertAllowed('git push -u origin feat/1-esqueleto', onFeature));

  test('«git push» parado en una rama de trabajo', () => assertAllowed('git push', onFeature));

  test('el primer commit de un repo vacío', () => assertAllowed('git commit -m "primer commit"', empty));

  test('comandos que no tocan las reglas', () => {
    assertAllowed('git status && git log --oneline -5', onMain);
    assertAllowed('gh pr view 12 && gh pr create --fill', onFeature);
    assertAllowed('gh api repos/BFChristian/codev/pulls/12', onFeature);
  });

  test('texto entre comillas que no es un comando', () => {
    assertAllowed('echo "git push origin main"', onFeature);
    assertAllowed('git commit -m "no hagas git push origin main && gh pr merge"', onFeature);
  });

  test('crear la rama y commitear en la misma cadena', () => {
    assertAllowed('git switch -c feat/2-otra && git commit -m cambio', onMain);
    assertAllowed('git checkout -b feat/3-otra && git commit -m cambio', onMain);
  });
});

describe('§4 · comandos encadenados: evalúa cada parte', () => {
  for (const [sep, label] of [[' && ', '&&'], ['; ', ';'], [' || ', '||'], [' | ', '|'], ['\n', 'salto de línea']]) {
    test(`frena el push a main después de ${label}`, () => {
      assertBlocked(`git status${sep}git push origin main`, onFeature, TO_PR);
    });
  }

  test('frena el push con redirección de salida', () => {
    assertBlocked('git push origin main 2>&1', onFeature, TO_PR);
  });

  test('sigue el cd hacia un repo en main', () => {
    assertBlocked(`cd "${onMain}" && git push`, onFeature, TO_PR);
  });

  test('entiende las rutas de Git Bash en Windows (/c/…)', { skip: process.platform !== 'win32' }, () => {
    const bashPath = onMain.replace(/\\/g, '/').replace(/^([a-zA-Z]):/, (_, drive) => `/${drive.toLowerCase()}`);
    assertBlocked(`cd ${bashPath} && git push`, onFeature, TO_PR);
  });

  test('frena el commit si la cadena vuelve a main', () => {
    assertBlocked('git switch main && git commit -m cambio', onFeature, CREATE_BRANCH);
    assertBlocked('git checkout main && git commit -m cambio', onFeature, CREATE_BRANCH);
  });

  test('sigue «git switch -» hacia la rama anterior', () => {
    const repo = makeRepo({ branch: 'feat/4-otra' });
    git(repo, 'switch', '--quiet', 'main');
    assertAllowed('git switch - && git commit -m cambio', repo);
  });

  test('el mensaje nombra la parte frenada', () => {
    const result = assertBlocked('git fetch && git push origin main', onFeature, TO_PR);
    assert.match(result.stderr, /Comando frenado: git push origin main/);
  });
});

describe('§4 · JSON inválido o sin tool_input.command: deja pasar', () => {
  for (const [label, input] of [
    ['JSON inválido', 'esto no es JSON'],
    ['vacío', ''],
    ['sin tool_input', '{"tool_name":"Bash"}'],
    ['command que no es texto', '{"tool_input":{"command":42}}'],
  ]) {
    test(label, () => {
      const result = runRaw(input);
      assert.equal(result.status, 0);
      assert.equal(result.stderr, '');
    });
  }
});

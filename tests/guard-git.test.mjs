// Tests de las guardas: un bloque por fila de la tabla de docs/diseno.md §4,
// más los casos que agrega la implementación.

import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

function run(command, cwd, tool = 'Bash', agent) {
  return runRaw(JSON.stringify({ tool_name: tool, tool_input: { command }, cwd, agent_type: agent }));
}

function assertBlocked(command, cwd, message, tool) {
  const result = run(command, cwd, tool);
  assert.equal(result.status, 2, `debería frenar: ${command}\nstderr: ${result.stderr}`);
  if (message) assert.match(result.stderr, message);
  return result;
}

function assertAllowed(command, cwd, tool) {
  const result = run(command, cwd, tool);
  assert.equal(result.status, 0, `debería dejar pasar: ${command}\nstderr: ${result.stderr}`);
  assert.equal(result.stderr, '');
}

const onMain = makeRepo();
const onFeature = makeRepo({ branch: 'feat/1-esqueleto' });
const empty = makeRepo({ commits: false });

const TO_PR = /Trabajá en una rama <tipo>\/<n>-<slug> y abrí un PR/;
const NO_REWRITE = /no se reescribe historia publicada/;
const CREATE_BRANCH = /Creá la rama primero/;
const NO_VERIFY = /no se saltean los hooks/;
const HIDDEN = /no se ve a qué rama va el push/;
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

describe('§4 · heredocs y here-strings: el texto no es un comando', () => {
  const plan = "<!-- codev:plan -->\n1. Guarda: no don't\ngit push origin main\ngh pr merge 3";

  test('deja pasar el plan que se comenta en el issue', () => {
    assertAllowed(`gh issue comment 1 --body-file - <<'EOF'\n${plan}\nEOF`, onFeature);
    assertAllowed(`gh issue comment 1 --body-file - <<EOF\n${plan}\nEOF`, onFeature);
    assertAllowed(`cat <<-"FIN" > plan.md\n${plan}\n\tFIN\ngit status`, onFeature);
  });

  test('deja pasar el mensaje de commit armado con cat y un heredoc', () => {
    assertAllowed(`git commit -m "$(cat <<'EOF'\nfix: algo (y "más)\n\n${plan}\nEOF\n)"`, onFeature);
  });

  test('deja pasar el here-string de PowerShell', () => {
    assertAllowed(`@'\n${plan}\n'@ | gh issue comment 1 --body-file -`, onFeature, 'PowerShell');
    assertAllowed(`@"\r\n${plan.replaceAll('\n', '\r\n')}\r\n"@ | gh issue comment 1 --body-file -`, onFeature, 'PowerShell');
  });

  test('sigue evaluando lo que viene antes y después', () => {
    assertBlocked("cat <<'EOF' > a.md\ntexto\nEOF\ngit push origin main", onFeature, TO_PR);
    assertBlocked("cat <<'EOF' && git push origin main\ntexto\nEOF", onFeature, TO_PR);
    assertBlocked("@'\ntexto\n'@ | Set-Content a.md; git push origin main", onFeature, TO_PR, 'PowerShell');
    assertBlocked('echo $((1<<2))\ngit push origin main', onFeature, TO_PR);
  });

  test('frena lo que sí se ejecuta: un heredoc a bash o una sustitución', () => {
    assertBlocked("bash <<'EOF'\ngit push origin main\nEOF", onFeature, TO_PR);
    assertBlocked('cat <<EOF\n$(git push origin main)\nEOF', onFeature, TO_PR);
  });
});

describe('§4 · comandos envueltos', () => {
  for (const command of [
    'bash -c "git push origin main"',
    "bash -lc 'cd . && git push origin main'",
    'pwsh -NoProfile -Command "git push origin main"',
    'cmd //c git push origin main',
    'eval "git push origin main"',
    'if true; then git push origin main; fi',
    'for i in 1; do git push origin main; done',
    '{ git push origin main; }',
    '! git push origin main',
    'env -i git push origin main',
    'env FOO=1 git push origin main',
    'sudo -E -u root git push origin main',
    'timeout -k 5 60 git push origin main',
    'nice -n 5 git push origin main',
    'echo "$(git push origin main)"',
    'echo `git push origin main`',
    'git -C $(pwd) push origin main',
    "# don't\ngit push origin main",
  ]) {
    test(`frena «${command.replace('\n', '⏎')}»`, () => assertBlocked(command, onFeature, TO_PR));
  }

  test('frena el push con xargs, que no muestra la rama', () => {
    assertBlocked('echo main | xargs git push origin', onFeature, HIDDEN);
  });

  test('frena los bloques de PowerShell', () => {
    assertBlocked('if ($true) {git push origin main}', onFeature, TO_PR, 'PowerShell');
  });

  test('un cd a una carpeta desconocida no pierde la rama actual', () => {
    assertBlocked('cd "$(git rev-parse --show-toplevel)" && git commit -m x', onMain, CREATE_BRANCH);
  });

  test('deja pasar los mismos envoltorios en una rama de trabajo', () => {
    assertAllowed('timeout 60 git push -u origin feat/1-esqueleto', onFeature);
    assertAllowed('bash -c "git push origin feat/1-esqueleto"', onFeature);
    assertAllowed('if git diff --quiet; then git push; fi', onFeature);
    assertAllowed('git ls-files | xargs git add', onFeature);
    assertAllowed("git commit -m 'usá `git push origin main`' # git push origin main; git push origin main", onFeature);
    assertAllowed('gh api repos/{owner}/{repo}/pulls/1 | Out-String', onFeature, 'PowerShell');
  });
});

describe('§4 · todas las ramas, hooks salteados y main por la API', () => {
  for (const command of ['git push --all', 'git push origin --branches', 'git push --mirror']) {
    test(`frena «${command}»`, () => assertBlocked(command, onFeature, TO_PR));
  }

  for (const command of [
    'git push --no-verify origin feat/1-esqueleto',
    'git commit --no-verify -m x',
    'git commit -n -m x',
    'git commit -anm x',
    'git -c core.hooksPath=/dev/null commit -m x',
  ]) {
    test(`frena «${command}»`, () => assertBlocked(command, onFeature, NO_VERIFY));
  }

  test('no confunde el mensaje ni otras opciones con --no-verify', () => {
    assertAllowed('git commit -m --no-verify', onFeature);
    assertAllowed('git commit -am "nota" -uno', onFeature);
    assertAllowed('git push -n origin feat/1-esqueleto', onFeature);
  });

  test('frena mover o borrar main con gh api, y deja leerla', () => {
    assertBlocked('gh api -X PATCH repos/o/r/git/refs/heads/main -f sha=abc', onFeature, TO_PR);
    assertBlocked('gh api --method=DELETE repos/o/r/git/refs/heads/master', onFeature, TO_PR);
    assertBlocked('gh api repos/o/r/git/refs/heads/main -f sha=abc', onFeature, TO_PR);
    assertAllowed('gh api repos/o/r/git/refs/heads/main', onFeature);
    assertAllowed('gh api -X PATCH repos/o/r/git/refs/heads/feat/x -f sha=abc', onFeature);
  });
});

describe('§4 · permisos por subagente', () => {
  const READS = [
    'git diff main...HEAD', 'git log main..HEAD --oneline', 'git status --short', 'git show HEAD:README.md', 'git branch',
    'git branch -a --list "*/12-*"', 'git branch --show-current', 'git branch -vv', 'git remote -v', 'git config --get user.name',
    'git stash list', 'git -C . log | head -5', 'gh issue view 12 --json title,body', 'gh pr list', 'gh pr diff 3', 'gh search issues login',
    "gh api repos/{owner}/{repo}/issues/12/dependencies/blocked_by --jq '.[].number'", 'npm test',
  ];
  const BRANCH_OR_REMOTE = [
    'git push -u origin feat/1-esqueleto', 'git switch -c feat/x', 'git checkout -- README.md', 'git stash', 'git restore .', 'git reset --hard',
    'git rebase main', 'git merge main', 'git clean -fd', 'git branch feat/x', 'git branch -D feat/x', 'git branch -m x', 'git tag v1',
    'git remote set-url origin x', 'git config user.name x', 'git worktree add ../x', 'git pull', 'bash -c "git push origin feat/x"',
  ];
  const GH_WRITES = ['gh issue create -t x', 'gh issue comment 12 -b x', 'gh pr create -f', 'gh pr checkout 3', 'gh api repos/o/r/issues/12/comments -f body=x', 'gh repo delete o/r'];
  const DEV = ['git add src/a.ts', 'git commit -m "feat(web): x (#12)"', 'git add a && git commit -m x', 'git mv a b', 'git rm a'];
  const status = (command, agent) => run(command, onFeature, 'Bash', agent).status;

  test('todos leen', () => {
    for (const agent of ['codev:planner', 'codev:dev', 'codev:reviewer', 'codev:tester']) for (const command of READS) assert.equal(status(command, agent), 0, `${agent}: ${command}`);
  });

  test('ninguno cambia la rama, el remoto ni GitHub', () => {
    for (const agent of ['codev:dev', 'codev:reviewer', 'codev:tester']) for (const command of [...BRANCH_OR_REMOTE, ...GH_WRITES]) assert.equal(status(command, agent), 2, `${agent}: ${command}`);
  });

  test('solo el dev commitea, y sin reescribir', () => {
    for (const command of DEV) {
      assert.equal(status(command, 'codev:dev'), 0, command);
      assert.equal(status(command, 'codev:planner'), 2, command);
      assert.equal(status(command, 'codev:reviewer'), 2, command);
      assert.equal(status(command, 'codev:tester'), 2, command);
    }
    assert.equal(status('git commit --amend --no-edit', 'codev:dev'), 2);
    assert.equal(run('git commit -m x', makeRepo(), 'Bash', 'codev:dev').status, 2, 'dev en main');
  });

  test('la sesión principal y los demás subagentes no cambian', () => {
    for (const agent of [undefined, 'Explore', 'otro:dev']) for (const command of ['git push -u origin feat/1-esqueleto', 'git stash', 'gh issue comment 12 -b x']) assert.equal(status(command, agent), 0, `${agent}: ${command}`);
  });
});

describe('§4 · si falla la guarda, frena', () => {
  test('un error del script frena y lo explica', () => {
    const result = run(`git ${'"$('.repeat(50000)}`, onFeature);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /falló el script/);
  });

  test('el hook pide frenar si no arranca o tarda de más', () => {
    const { hooks } = JSON.parse(readFileSync(new URL('../plugins/codev/hooks/hooks.json', import.meta.url), 'utf8'));
    for (const hook of hooks.PreToolUse.flatMap((entry) => entry.hooks)) assert.equal(hook.onFailure, 'block');
  });
});

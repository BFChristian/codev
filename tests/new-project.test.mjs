// Tests de la skill new-project (docs/diseno.md §8): que estén todas las
// plantillas, que no quede nada propio de Inqüleados y que cada marcador esté
// en la tabla de SKILL.md.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL_DIR = fileURLToPath(new URL('../plugins/codev/skills/new-project/', import.meta.url));
const PLANTILLAS = join(SKILL_DIR, 'plantillas');
const SKILL = readFileSync(join(SKILL_DIR, 'SKILL.md'), 'utf8');

// Rutas relativas con «/», también en Windows.
const files = readdirSync(PLANTILLAS, { recursive: true })
  .filter((path) => statSync(join(PLANTILLAS, path)).isFile())
  .map((path) => path.split(sep).join('/'))
  .sort();

const read = (path) => readFileSync(join(PLANTILLAS, path), 'utf8');

describe('§8 · plantillas', () => {
  const expected = [
    '.claude/settings.json',
    '.githooks/pre-push',
    '.github/ISSUE_TEMPLATE/1-historia.yml',
    '.github/ISSUE_TEMPLATE/2-tarea.yml',
    '.github/ISSUE_TEMPLATE/3-bug.yml',
    '.github/ISSUE_TEMPLATE/4-decision.yml',
    '.github/ISSUE_TEMPLATE/5-epica.yml',
    '.github/ISSUE_TEMPLATE/config.yml',
    '.github/pull_request_template.md',
    'CLAUDE.base.md',
    'docs/adr/0000-plantilla.md',
    'docs/flujo-de-trabajo.md',
  ];

  test('están todas las de §8, y ninguna más', () => {
    assert.deepEqual(files, [...expected].sort());
  });

  test('no quedó nada propio de Inqüleados', () => {
    const own = [
      /inq[uü]leados/i,
      /drive\.google\.com/i,
      /\bCABA\b/,
      /PostGIS|Prisma|MapLibre|NestJS|Turborepo/,
      /\b[23]\.1\b/, // secciones de su doc de Drive (2.1 Roadmap, 3.1 Arquitectura)
      /Fase 0/i,
      /ERR-/,
      /area:/,
    ];
    for (const path of files) {
      const text = read(path);
      for (const pattern of own) {
        assert.doesNotMatch(text, pattern, `${path} tiene algo de Inqüleados: ${pattern}`);
      }
    }
  });

  test('las plantillas de issues son formularios con nombre, descripción y cuerpo', () => {
    for (const path of files.filter((p) => /ISSUE_TEMPLATE\/\d-.*\.yml$/.test(p))) {
      const text = read(path);
      for (const key of ['name:', 'description:', 'body:']) {
        assert.match(text, new RegExp(`^${key}`, 'm'), `${path} no tiene ${key}`);
      }
    }
  });

  test('config.yml pone la URL de la doc entre comillas', () => {
    // Un link de Drive o Notion con «#» o «: » rompería el YAML sin comillas.
    assert.match(read('.github/ISSUE_TEMPLATE/config.yml'), /^\s+url: "\{\{doc_url\}\}"$/m);
  });

  test('la plantilla Decisión lleva la etiqueta decisión', () => {
    assert.match(read('.github/ISSUE_TEMPLATE/4-decision.yml'), /^labels: \["decisión"\]$/m);
  });
});

describe('§8 · marcadores', () => {
  const markersIn = (text) => new Set([...text.matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)].map((m) => m[1]));
  const table = new Set([...SKILL.matchAll(/^\s*\| `\{\{(\w+)\}\}` \|/gm)].map((m) => m[1]));
  const used = new Set(files.flatMap((path) => [...markersIn(read(path))]));

  test('SKILL.md tiene la tabla de marcadores', () => {
    assert.ok(table.size > 0, 'no encontré la tabla de marcadores en SKILL.md');
  });

  test('cada marcador de las plantillas está en la tabla de SKILL.md', () => {
    for (const marker of used) assert.ok(table.has(marker), `{{${marker}}} no está en la tabla de SKILL.md`);
  });

  test('cada marcador de la tabla se usa en alguna plantilla', () => {
    for (const marker of table) assert.ok(used.has(marker), `{{${marker}}} no se usa en ninguna plantilla`);
  });
});

describe('§8 · .claude/settings.json', () => {
  const settings = JSON.parse(read('.claude/settings.json'));

  test('activa codev y sabe de dónde instalarlo', () => {
    assert.equal(settings.enabledPlugins['codev@bfchristian'], true);
    assert.deepEqual(settings.extraKnownMarketplaces.bfchristian.source, { source: 'github', repo: 'BFChristian/codev' });
  });

  test('deja leer los temas de standards sin pedir permiso', () => {
    assert.deepEqual(settings.permissions.allow, ['Read(~/.claude/plugins/cache/bfchristian/**)']);
  });

  test('trae el deny de respaldo', () => {
    const deny = settings.permissions.deny;
    for (const rule of ['Bash(git push origin main)', 'Bash(git push --force *)', 'Bash(gh pr merge *)']) {
      assert.ok(deny.includes(rule), `falta ${rule}`);
    }
  });
});

describe('§8 · .githooks/pre-push', () => {
  const hook = join(PLANTILLAS, '.githooks/pre-push');
  const push = (refs, env = {}) =>
    spawnSync('sh', [hook, 'origin', 'https://example.invalid/repo.git'], {
      input: refs,
      encoding: 'utf8',
      env: { ...process.env, ALLOW_MAIN_PUSH: '', ...env },
    });
  const ZERO = '0'.repeat(40);
  const SHA = 'a'.repeat(40);

  test('es ejecutable', { skip: process.platform === 'win32' }, () => {
    assert.ok(statSync(hook).mode & 0o111, 'pre-push no tiene permiso de ejecución');
  });

  test('frena el push a main', () => {
    const result = push(`refs/heads/main ${SHA} refs/heads/main ${ZERO}\n`);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /No se hace push a main/);
  });

  test('frena el push a master', () => {
    const result = push(`refs/heads/master ${SHA} refs/heads/master ${ZERO}\n`);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /No se hace push a master/);
  });

  test('deja pasar el push de una rama', () => {
    assert.equal(push(`refs/heads/feat/1-x ${SHA} refs/heads/feat/1-x ${ZERO}\n`).status, 0);
  });

  test('con ALLOW_MAIN_PUSH=1 deja pasar el primer push a main', () => {
    assert.equal(push(`refs/heads/main ${SHA} refs/heads/main ${ZERO}\n`, { ALLOW_MAIN_PUSH: '1' }).status, 0);
  });
});

describe('§8 · skill', () => {
  test('la invoca solo Christian', () => {
    assert.match(SKILL, /^name: new-project$/m);
    assert.match(SKILL, /^disable-model-invocation: true$/m);
  });

  test('la lista de clics de «Configuración inicial» cubre §8', () => {
    const flujo = read('docs/flujo-de-trabajo.md');
    const section = flujo.slice(flujo.indexOf('## Configuración inicial'));
    for (const item of [/Tipos de issue/, /`decisión`/, /Project/, /solo squash/, /borrar la rama/, /Ruleset «Protect main»/]) {
      assert.match(section, item, `a la lista de clics le falta ${item}`);
    }
  });
});

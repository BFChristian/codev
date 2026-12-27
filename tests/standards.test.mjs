// Tests de la skill standards (docs/diseno.md §6.1): que cada tema esté en la
// tabla del SKILL.md, con fecha, fuentes y pocas reglas, que los subagentes lo
// usen y que toda regla citada en el plugin o la doc exista.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const PLUGIN = join(ROOT, 'plugins', 'codev');
const SKILL_DIR = join(PLUGIN, 'skills', 'standards');
const SKILL = readFileSync(join(SKILL_DIR, 'SKILL.md'), 'utf8');

const topics = Object.fromEntries(
  readdirSync(join(SKILL_DIR, 'temas')).map((file) => [file, readFileSync(join(SKILL_DIR, 'temas', file), 'utf8')]),
);
const rulesOf = (text) => [...text.matchAll(/^- \*\*([A-Z]{3})-(\d+) · /gm)].map(([, prefix, n]) => ({ prefix, n: Number(n) }));
const known = new Set(Object.values(topics).flatMap((text) => rulesOf(text).map(({ prefix, n }) => `${prefix}-${n}`)));

describe('§6.1 · temas', () => {
  test('la tabla del SKILL.md nombra todos los temas, y ninguno de más', () => {
    const listed = [...SKILL.matchAll(/^\| [^|]+ \| `([a-z-]+\.md)` \|/gm)].map(([, file]) => file);
    assert.deepEqual(listed.sort(), Object.keys(topics).sort());
  });

  for (const [file, text] of Object.entries(topics)) {
    test(`${file} tiene fecha, fuentes y hasta 15 reglas numeradas en orden`, () => {
      assert.match(text, /^Revisado: \d{4}-\d{2}-\d{2}\b/m);
      assert.match(text.split('## Fuentes')[1] ?? '', /\]\(https:\/\//);
      const rules = rulesOf(text);
      assert.ok(rules.length > 0 && rules.length <= 15, `${rules.length} reglas`);
      assert.equal(new Set(rules.map(({ prefix }) => prefix)).size, 1);
      assert.deepEqual(rules.map(({ n }) => n), rules.map((_, i) => i + 1));
    });
  }

  test('cada tema tiene su propio prefijo', () => {
    const prefixes = Object.values(topics).map((text) => rulesOf(text)[0].prefix);
    assert.equal(new Set(prefixes).size, prefixes.length);
  });

  test('toda regla citada existe', () => {
    const prefixes = [...new Set([...known].map((rule) => rule.split('-')[0]))].join('|');
    const files = [
      ...['agents', 'skills'].flatMap((dir) => readdirSync(join(PLUGIN, dir), { recursive: true }).map((path) => join(PLUGIN, dir, path))),
      ...readdirSync(join(ROOT, 'docs')).map((path) => join(ROOT, 'docs', path)),
    ].filter((path) => path.endsWith('.md'));
    for (const path of files) {
      for (const [rule] of readFileSync(path, 'utf8').matchAll(new RegExp(`\\b(?:${prefixes})-\\d+\\b`, 'g'))) {
        assert.ok(known.has(rule), `${path} cita ${rule}, que no existe`);
      }
    }
  });
});

describe('§6.1 · quién los usa', () => {
  for (const agent of ['planner', 'dev', 'reviewer']) {
    test(`${agent} sabe dónde están`, () => {
      const text = readFileSync(join(PLUGIN, 'agents', `${agent}.md`), 'utf8');
      assert.ok(text.includes('${CLAUDE_PLUGIN_ROOT}/skills/standards/'));
    });
  }

  test('datos personales cubre los países pedidos', () => {
    for (const country of ['Argentina', 'Unión Europea', 'Estados Unidos', 'Brasil', 'Reino Unido']) {
      assert.match(topics['datos-personales.md'], new RegExp(`^\\| \\*\\*${country}\\*\\* \\|`, 'm'));
    }
  });
});

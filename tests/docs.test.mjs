// Tests de la documentación (README, CLAUDE.md y docs/): que cada link relativo
// apunte a un archivo que existe, que cada ancla exista en su destino con el
// slug que arma GitHub, y que no queden marcadores como <n> fuera de código,
// porque GitHub los toma como HTML y no los muestra.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const DOCS = [
  'README.md',
  'CLAUDE.md',
  ...readdirSync(join(ROOT, 'docs'))
    .filter((file) => file.endsWith('.md'))
    .map((file) => `docs/${file}`),
];

// El texto sin bloques de código ni código en línea: ahí ni los links ni los
// marcadores cuentan. También saca los bloques dentro de una cita (> ```).
const prose = (text) => text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');

// El slug de un título, como lo arma GitHub: minúsculas, sin puntuación salvo
// guiones y guiones bajos, espacios por guiones y -1, -2… si se repite.
const anchorsOf = (text) => {
  const seen = new Map();
  const anchors = new Set();
  const withoutCode = text.replace(/```[\s\S]*?```/g, '');
  for (const [, title] of withoutCode.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const base = title
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-');
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    anchors.add(count ? `${base}-${count}` : base);
  }
  return anchors;
};

const read = (path) => readFileSync(join(ROOT, path), 'utf8');

describe('documentación', () => {
  test('cada link relativo apunta a un archivo que existe y a un ancla que existe', () => {
    const broken = [];
    for (const doc of DOCS) {
      for (const [, link] of prose(read(doc)).matchAll(/\]\(([^)\s]+)\)/g)) {
        if (/^[a-z]+:/i.test(link)) continue;
        const [path, anchor] = link.split('#');
        const target = path ? resolve(ROOT, dirname(doc), path) : resolve(ROOT, doc);
        if (!existsSync(target)) {
          broken.push(`${doc}: ${link} (no existe ${relative(ROOT, target)})`);
          continue;
        }
        if (anchor && target.endsWith('.md')) {
          const anchors = anchorsOf(readFileSync(target, 'utf8'));
          if (!anchors.has(decodeURIComponent(anchor))) broken.push(`${doc}: ${link} (no existe el ancla)`);
        }
      }
    }
    assert.deepEqual(broken, []);
  });

  test('no hay marcadores <…> fuera de código, que GitHub no muestra', () => {
    const found = [];
    for (const doc of DOCS) {
      for (const [tag] of prose(read(doc)).matchAll(/<\/?[a-zA-Z][^>\n]*>/g)) found.push(`${doc}: ${tag}`);
    }
    assert.deepEqual(found, []);
  });
});

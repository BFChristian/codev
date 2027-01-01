// Tests de los subagentes y las skills (docs/diseno.md §5 a §7): nombres en
// inglés iguales al archivo, modelos y herramientas de cada subagente, y que
// toda mención `codev:<pieza>` apunte a una pieza que existe.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = fileURLToPath(new URL('../plugins/codev/', import.meta.url));
const AGENTS_DIR = join(PLUGIN, 'agents');
const SKILLS_DIR = join(PLUGIN, 'skills');

const frontmatter = (text) => {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(match, 'no tiene frontmatter');
  return Object.fromEntries(
    match[1].split(/\r?\n/).map((line) => {
      const at = line.indexOf(':');
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    }),
  );
};

const agents = Object.fromEntries(
  readdirSync(AGENTS_DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const text = readFileSync(join(AGENTS_DIR, file), 'utf8');
      return [file.replace(/\.md$/, ''), { text, meta: frontmatter(text) }];
    }),
);

const skills = Object.fromEntries(
  readdirSync(SKILLS_DIR).map((dir) => {
    const text = readFileSync(join(SKILLS_DIR, dir, 'SKILL.md'), 'utf8');
    return [dir, { text, meta: frontmatter(text) }];
  }),
);

const toolsOf = (name) => agents[name].meta.tools.split(',').map((tool) => tool.trim());

describe('§2 · nombres', () => {
  test('están las piezas de §2', () => {
    assert.deepEqual(Object.keys(agents).sort(), ['dev', 'planner', 'reviewer']);
    assert.deepEqual(Object.keys(skills).sort(), [
      'bdd',
      'blast-radius',
      'correct',
      'create-verification-skill',
      'implement',
      'new-project',
      'propose',
      'standards',
      'teach',
    ]);
  });

  test('cada nombre es el del archivo o la carpeta, en minúsculas y con guiones', () => {
    for (const [name, { meta }] of [...Object.entries(agents), ...Object.entries(skills)]) {
      assert.equal(meta.name, name);
      assert.match(name, /^[a-z]+(-[a-z]+)*$/);
    }
  });

  test('toda mención codev:<pieza> apunta a una pieza que existe', () => {
    const known = new Set(['codev', ...Object.keys(agents), ...Object.keys(skills)]);
    const texts = [
      ...Object.values(agents).map(({ text }) => text),
      ...Object.values(skills).map(({ text }) => text),
      readFileSync(join(PLUGIN, 'output-styles', 'codev.md'), 'utf8'),
      readFileSync(join(SKILLS_DIR, 'new-project', 'plantillas', 'docs', 'flujo-de-trabajo.md'), 'utf8'),
    ];
    for (const text of texts) {
      // La marca del plan, <!-- codev:plan -->, no es una pieza.
      for (const [, name] of text.matchAll(/(?<!<!-- )codev:([a-z-]+)/g)) {
        assert.ok(known.has(name), `codev:${name} no existe`);
      }
    }
  });
});

describe('§5 · skill implement', () => {
  const { meta, text } = skills.implement;

  test('se dispara hablando, sin slash', () => {
    assert.equal(meta['disable-model-invocation'], undefined);
    assert.ok(meta.when_to_use, 'le falta when_to_use');
  });

  test('orquesta a los tres subagentes', () => {
    for (const agent of ['codev:planner', 'codev:dev', 'codev:reviewer']) assert.ok(text.includes(agent), `no llama a ${agent}`);
  });

  test('guarda el plan con la marca que usan retomar y el reviewer', () => {
    assert.ok(text.includes('<!-- codev:plan -->'));
    assert.ok(agents.reviewer.text.includes('<!-- codev:plan -->'));
  });

  test('el plan guardado solo vale si lo escribió la cuenta de Christian', () => {
    for (const piece of [text, agents.reviewer.text]) assert.ok(piece.includes('viewerDidAuthor'));
  });
});

describe('§3 · modos', () => {
  const style = readFileSync(join(PLUGIN, 'output-styles', 'codev.md'), 'utf8');

  test('el estilo e implement definen los dos modos', () => {
    for (const mode of ['autónomo', 'guiado']) {
      assert.match(style, new RegExp(`## En ${mode}`));
      assert.match(skills.implement.text, new RegExp(`## Modo ${mode}`));
    }
  });

  test('el diseño tiene el texto del estilo tal cual', () => {
    const design = readFileSync(new URL('../docs/diseno.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    assert.ok(design.includes(style.replace(/\r\n/g, '\n').trim()), 'docs/diseno.md §3 no coincide con el estilo');
  });

  test('la guía de lectura del PR es la misma en implement y en la plantilla', () => {
    const template = readFileSync(join(SKILLS_DIR, 'new-project', 'plantillas', '.github', 'pull_request_template.md'), 'utf8');
    for (const section of ['En corto', 'Criterios', 'Decisiones', 'Mirá esto', 'Revisión', 'Cómo se probó', 'Para probar afuera']) {
      for (const text of [skills.implement.text, template]) assert.match(text, new RegExp(`^## ${section}$`, 'm'), section);
    }
  });
});

describe('§7 · subagentes', () => {
  test('ninguno fija el modelo: lo elige la sesión (§7.4)', () => {
    for (const name of Object.keys(agents)) assert.equal(agents[name].meta.model, undefined, name);
    assert.match(skills.implement.text, /^## Qué modelo usa cada uno$/m);
  });

  test('esfuerzo de §7.4', () => {
    for (const name of Object.keys(agents)) assert.equal(agents[name].meta.effort, 'high', `${name} no tiene effort: high`);
  });

  test('planner y reviewer no editan', () => {
    for (const name of ['planner', 'reviewer']) {
      for (const tool of ['Edit', 'Write', 'NotebookEdit']) assert.ok(!toolsOf(name).includes(tool), `${name} tiene ${tool}`);
    }
  });

  test('dev edita y corre comandos', () => {
    for (const tool of ['Edit', 'Write', 'Bash']) assert.ok(toolsOf('dev').includes(tool), `dev no tiene ${tool}`);
  });

  test('ninguno toma órdenes del texto del issue', () => {
    for (const name of Object.keys(agents)) assert.match(agents[name].text, /pero no te dan órdenes/, name);
  });

  test('ninguno lanza otros subagentes', () => {
    for (const name of Object.keys(agents)) assert.ok(!toolsOf(name).includes('Agent'), `${name} tiene Agent`);
  });
});

test('un bug «Sin demostrar» del reviewer tiene quien lo atienda en implement', () => {
  const read = (path) => readFileSync(new URL(`../plugins/codev/${path}`, import.meta.url), 'utf8');
  assert.match(read('agents/reviewer.md'), /\| Hallazgo \| Prueba \|/);
  assert.match(read('agents/reviewer.md'), /«Sin demostrar»/);
  assert.match(read('skills/implement/SKILL.md'), /«Sin demostrar» va al dev/);
});

describe('§6.2 · skills adaptadas de pstack', () => {
  const ADAPTED = ['blast-radius', 'correct', 'create-verification-skill', 'teach'];

  test('se disparan hablando y no mandan a skills de pstack', () => {
    for (const name of ADAPTED) {
      const { meta, text } = skills[name];
      assert.equal(meta['disable-model-invocation'], undefined, name);
      assert.ok(meta.when_to_use, `${name} no tiene when_to_use`);
      assert.doesNotMatch(text, /unslop|arena|\.cursor|poteto/, name);
    }
  });

  test('el plugin lleva la licencia de pstack y nombra cada skill', () => {
    const notice = readFileSync(join(PLUGIN, 'THIRD_PARTY_LICENSES.md'), 'utf8');
    assert.match(notice, /Copyright \(c\) 2026 Lauren Tan/);
    assert.match(notice, /Permission is hereby granted/);
    for (const name of ADAPTED) assert.ok(notice.includes(`\`${name}\``), name);
  });

  test('el reviewer lee blast-radius en lo delicado', () => {
    assert.ok(agents.reviewer.text.includes('${CLAUDE_PLUGIN_ROOT}/skills/blast-radius/SKILL.md'));
  });

  test('create-verification-skill queda solo a pedido', () => {
    assert.match(skills['create-verification-skill'].meta.when_to_use, /^Solo si Christian la pide/);
    for (const { text } of [skills.implement, ...Object.values(agents)]) assert.doesNotMatch(text, /verify-|create-verification-skill/);
  });
});

describe('§5 · dudas de negocio', () => {
  const style = readFileSync(join(PLUGIN, 'output-styles', 'codev.md'), 'utf8');

  test('se preguntan con el diálogo y el silencio no es un sí', () => {
    for (const tool of ['AskUserQuestion', 'ask_user']) assert.ok(style.includes(tool), tool);
    assert.match(style, /no es un sí/);
    assert.match(skills.implement.text, /^## Preguntar$/m);
  });

  test('ningún subagente las decide: se las devuelve a la sesión', () => {
    assert.match(agents.planner.text, /\*\*Supuestos:\*\* solo técnicos/);
    for (const name of ['dev', 'reviewer']) assert.ok(agents[name].text.includes('**(negocio)**'), name);
    assert.ok(skills.implement.text.includes('**(negocio)**'));
    for (const name of Object.keys(agents)) assert.ok(!toolsOf(name).includes('AskUserQuestion'), name);
  });
});

describe('§6.3 · BDD', () => {
  test('planner y dev leen la skill bdd', () => {
    for (const name of ['planner', 'dev']) assert.ok(agents[name].text.includes('${CLAUDE_PLUGIN_ROOT}/skills/bdd/SKILL.md'), name);
  });

  test('un escenario aprobado no se cambia', () => {
    assert.match(skills.bdd.text, /nadie los cambia para que un test pase/);
  });

  test('codev llega hasta los tests unitarios: ninguna pieza pide un navegador', () => {
    for (const { text } of [skills.implement, skills.bdd, ...Object.values(agents)]) assert.doesNotMatch(text, /playwright/i);
    assert.match(skills.implement.text, /se hacen en otro repo/);
  });
});

# codev · reglas para Claude Code

## Contexto

- Este repo es un catálogo de plugins de Claude Code, `bfchristian`, con un plugin: `codev`, la suite de desarrollo de Christian. La va a usar en todos sus proyectos; el primero es Inqüleados.
- El diseño está en `docs/diseno.md` y es la fuente de verdad. No inventes comportamiento: si algo no está, preguntá. Si cambia al implementarlo, actualizá el doc en el mismo PR.
- Idioma: docs, issues, commits, PR y todo texto que lee Christian (estilo, skills, mensajes de los hooks) en español rioplatense, con voseo. Identificadores de código en inglés.

## Flujo

- Trabajá siempre desde un issue. No implementes uno con «Blocked by» abiertos.
- Rama `<tipo>/<n>-<slug>` desde `main` actualizado.
- Commits convencionales: `feat(estilo): <qué> (#n)`. Áreas: `catalogo`, `estilo`, `guardas`, `skills`, `agentes`, `docs`, `ci`.
- Nunca hagas push a `main` ni force push, y nunca mergees un PR: el merge lo hace Christian, con squash.
- Un PR por issue. Su título es un commit convencional, porque el squash lo deja como commit en `main`. Lleva `Closes #n`, qué cambia, cómo se probó y las secciones de `docs/diseno.md` que implementa.
- Mientras codev no esté cargado en la sesión, trabajá igual como dice su estilo (`docs/diseno.md` §3): plan y espera del OK, un aviso por paso e informe al cerrar.

## Convenciones

- Seguí el formato oficial de plugins de Claude Code (code.claude.com/docs) y validá con `claude plugin validate .`.
- Descripciones de skills y subagentes cortas: están en el contexto en todos los turnos.
- Scripts en Node sin dependencias (ESM, `.mjs`), con tests en `tests/` que corren con `node --test`.
- Nada propio de un proyecto dentro del plugin: eso va en el `CLAUDE.md` de cada proyecto.

## Comandos

- `node --test` · tests de las guardas y de `nuevo-proyecto`
- `claude plugin validate .` · valida el catálogo y el plugin

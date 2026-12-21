# codev · reglas para Claude Code

## Contexto

- Este repo es un catálogo de plugins de Claude Code, `bfchristian`, con un plugin: `codev`, la suite de desarrollo de Christian. La va a usar en todos sus proyectos; el primero es Inqüleados.
- El diseño está en `docs/diseno.md` y es la fuente de verdad. No inventes comportamiento: si algo no está, preguntá. Si cambia al implementarlo, actualizá el doc en el mismo PR.
- codev no se activa en este repo: es el kit. Se prueba en un repo de prueba, con el catálogo apuntando a este clon (README, «Desarrollar en local»).

## Documentación

| Archivo | Para qué | Se actualiza cuando cambia… |
| --- | --- | --- |
| `README.md` | La portada: qué es, instalar, usar en corto y actualizar | Una pieza, la instalación o un comando |
| `docs/uso.md` | Cómo se trabaja con codev en un proyecto, con diagramas y ejemplos | Lo que dice o ve Christian al usarlo |
| `docs/arquitectura.md` | Las piezas, quién llama a quién, el contexto y las guardas | Una pieza, su modelo, sus herramientas o las guardas |
| `docs/diseno.md` | La fuente de verdad: el texto de cada pieza y el porqué | Cualquier comportamiento |

Las guías explican y enlazan al diseño: no copian su texto. Si un cambio toca varias, van todas en el mismo PR.
- Idioma: docs, issues, commits, PR y todo texto que lee Christian (estilo, skills, mensajes de los hooks) en español rioplatense, con voseo. Identificadores de código en inglés.

## Flujo

- Este repo va liviano: el flujo con issues, «Blocked by» y `reviewer` es para los proyectos que usan codev, no para el plugin.
- No hace falta issue. Cuando Christian pide algo, lo hacés en una rama `<tipo>/<slug>` desde `main` actualizado y abrís el PR.
- Commits convencionales: `feat(estilo): <qué>`. Áreas: `catalogo`, `estilo`, `guardas`, `skills`, `agentes`, `docs`, `ci`.
- Nunca hagas push a `main` ni force push, y nunca mergees un PR: el merge lo hace Christian, con squash.
- El título del PR es un commit convencional, porque el squash lo deja como commit en `main`. Lleva qué cambia y cómo se probó.
- Si el cambio llega a quien tiene el plugin instalado, subí `version` en `plugin.json`: sin eso, `claude plugin update` no lo trae.
- Como codev no se activa acá, trabajá igual como dice su estilo (`docs/diseno.md` §3): plan por bloques y espera del OK, el diff de cada bloque e informe al cerrar.

## Convenciones

- Seguí el formato oficial de plugins de Claude Code (code.claude.com/docs) y validá con `claude plugin validate .`.
- Descripciones de skills y subagentes cortas: están en el contexto en todos los turnos.
- Scripts en Node sin dependencias (ESM, `.mjs`), con tests en `tests/` que corren con `node --test`.
- Nada propio de un proyecto dentro del plugin: eso va en el `CLAUDE.md` de cada proyecto.

## Comandos

- `node --test` · tests de las guardas, de `new-project`, de los subagentes y skills y de los links de la doc
- `claude plugin validate .` · valida el catálogo y el plugin

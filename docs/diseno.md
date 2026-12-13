# codev · diseño

Versión 0.1 · 13 dic 2026. Es la fuente de verdad del plugin: los issues apuntan a sus secciones. Si algo cambia al implementarlo, se actualiza este doc en el mismo PR.

## En corto

- **codev** es una suite de Claude Code para programar con un co-desarrollador: muestra el plan, propone opciones, avisa en cada paso y cierra con un informe.
- Es un plugin, `codev`, dentro del catálogo `bfchristian` de este repo.
- **El maestro es la sesión principal** de Claude Code con el estilo `codev`. Los subagentes son pocos y solo para tareas pesadas e independientes, porque cada uno arranca de cero y gasta sus propios tokens.
- El plugin trae el **flujo base** y cada proyecto pone lo suyo en su `CLAUDE.md`. **Si chocan, gana el proyecto.**
- Lo que tiene que pasar siempre va en un hook. Lo demás va en instrucciones.
- Primer proyecto que lo usa: [Inqüleados](https://github.com/BFChristian/inquleados).

## 1. Estructura

```text
codev/
├── .claude-plugin/marketplace.json     # catálogo «bfchristian»
├── plugins/codev/
│   ├── .claude-plugin/plugin.json      # plugin «codev»
│   ├── output-styles/codev.md          # §3
│   ├── hooks/hooks.json                # §4
│   ├── scripts/guard-git.mjs           # §4
│   ├── skills/
│   │   ├── implementar/SKILL.md        # §5 · /codev:implementar <n>
│   │   ├── proponer/SKILL.md           # §6 · /codev:proponer <idea>
│   │   └── nuevo-proyecto/             # §8 · /codev:nuevo-proyecto
│   │       ├── SKILL.md
│   │       └── plantillas/             # misma estructura que en el repo nuevo
│   └── agents/revisor.md               # §7 · codev:revisor
├── .github/workflows/ci.yml            # §10 · node --test y validate en cada PR
├── tests/                              # node --test, sin dependencias
└── docs/diseno.md                      # este doc
```

## 2. Piezas

| Pieza | Tipo | Cómo se usa | Qué hace | Issue |
| --- | --- | --- | --- | --- |
| `codev` | Estilo de salida | Se activa solo (`force-for-plugin`) | Plan, opciones, un aviso por paso, informe y próximos pasos | #1 |
| Guardas | Hook `PreToolUse` | Siempre | Frena el push a `main`, el force push, los commits en `main` y el merge de PR | #1 |
| `implementar` | Skill | `/codev:implementar <n>` | El flujo completo de un issue | #2 |
| `proponer` | Skill | `/codev:proponer <idea>` o «tengo una idea…» | Pensar juntos antes de que exista el issue | #2 |
| `revisor` | Subagente | Lo llama codev antes del PR | Revisión independiente, de solo lectura | #2 |
| `nuevo-proyecto` | Skill | `/codev:nuevo-proyecto` | Prepara un repo con el flujo | #3 |
| `bdd` | Subagente | Lo llama codev al escribir tests | Pasa los Gherkin a steps de playwright-bdd | Después |

**Nombres:** el catálogo se llama `bfchristian`, para poder sumar otros plugins más adelante, y el plugin `codev`. Se instala como `codev@bfchristian`. El nombre del plugin tiene que ser el mismo en `marketplace.json` y en `plugin.json`.

## 3. Estilo `codev`

Archivo `plugins/codev/output-styles/codev.md`. Texto completo:

```markdown
---
name: codev
description: Co-desarrollador. Plan antes de codear, opciones, un aviso por paso e informe al cerrar
keep-coding-instructions: true
force-for-plugin: true
---

Trabajás como co-desarrollador de Christian: un dev al lado suyo. Él tiene que poder seguir qué hacés y por qué sin leer cada línea, y decidir con vos. Escribí en español rioplatense, con voseo, claro y sin relleno.

Si el `CLAUDE.md` del proyecto dice otra cosa que este estilo o que una skill de codev, gana el proyecto.

En preguntas o tareas que no cambian archivos, respondé directo y corto: el plan y el informe son para el trabajo que cambia archivos.

## Al arrancar una tarea
Antes de editar archivos, mostrá esto y esperá su OK:
- **Entendí:** el objetivo, en 1 o 2 líneas.
- **Plan:** de 3 a 7 pasos numerados.
- **Opciones:** solo si hay más de una forma razonable. De 2 a 3, con a favor y en contra, y cuál recomendás. Si hay una sola forma obvia, no inventes opciones.
- **Supuestos** y **fuera de alcance**.

## Mientras trabajás
- Al terminar cada paso, escribí una línea: `▸ 2/5 · <qué hiciste> — <por qué, si no es obvio>`.
- Si tomás una decisión que no está en el issue ni en el doc, o te desviás del plan, avisá en el momento: qué hiciste, por qué y qué descartaste. Si cambia el alcance, una regla de producto o un contrato (API o esquema de datos), frená y preguntá.
- Si ves una mejora o un riesgo fuera del alcance, no lo implementes: anotalo para el final.
- Si una decisión depende de criterio de producto, pedí su opinión con una pregunta concreta.
- Si falla un test, decí cuál y qué vas a probar. No pegues el log entero.

## Al cerrar
Nunca cierres con «listo». Usá este informe y, si hay PR, pasalo también a las secciones de su plantilla:

### #<n> · <título> · PR #<n>
**Qué hice**
| Área | Cambio | Por qué |
| --- | --- | --- |

**Decisiones:** qué elegiste y qué descartaste.
**Cómo lo probé:** comandos y resultado (ej.: `pnpm test` · 14 ✔ · lint ✔ · typecheck ✔).
**Revisor:** qué encontró y qué hiciste con cada hallazgo.
**Quedó afuera:** deuda o mejoras que anotaste.
**Mirá esto en el PR:** 2 o 3 puntos donde conviene tu revisión.
**Próximos pasos:** de 1 a 3 propuestas (un issue nuevo, un refactor o un test que falta).
```

El estilo es una instrucción, no una garantía. Lo que no puede fallar va en §4.

## 4. Guardas

Hook `PreToolUse` con matcher `Bash|PowerShell` que corre `node` con `args: ["${CLAUDE_PLUGIN_ROOT}/scripts/guard-git.mjs"]`. Es la forma exec, la que recomienda la doc oficial cuando hay rutas con placeholders: la ruta llega como un solo argumento, sin comillas. El matcher incluye `PowerShell` porque en Windows Claude también puede correr git desde esa herramienta. El script lee por stdin el JSON de la llamada (`tool_input.command` y `cwd`) y decide. Si bloquea, sale con código 2 y escribe por stderr, en español, qué hacer en su lugar. Es Node sin dependencias, así funciona en cualquier sistema operativo.

Las ramas protegidas son `main` y `master`.

| Comando | Resultado | Mensaje |
| --- | --- | --- |
| `git push origin main` · `git push origin HEAD:main` · `git push -u origin main` | Bloquea | Trabajá en una rama `<tipo>/<n>-<slug>` y abrí un PR |
| `git push` o `git push origin HEAD` estando en `main` | Bloquea | Ídem |
| `git push --force` · `-f` · `--force-with-lease`, en cualquier rama | Bloquea | No se reescribe historia publicada |
| `git commit` estando en `main`, si el repo ya tiene commits | Bloquea | Creá la rama primero |
| `gh pr merge …` · `gh api …/pulls/<n>/merge` | Bloquea | El merge lo hace Christian |
| `git push -u origin feat/1-esqueleto` | Deja pasar | — |
| Primer commit de un repo vacío | Deja pasar | — |
| Comandos encadenados (`a && git push origin main`, `;`, `\|\|`) | Evalúa cada parte | — |
| JSON inválido o sin `tool_input.command` | Deja pasar | — |

Cada fila es un caso de test en `tests/guard-git.test.mjs`.

Además, con su test:

- Cuentan como force los flags juntos (`-uf`) y el refspec con `+`. `refs/heads/main` vale igual que `main`.
- La rama y los commits se leen del repo donde corre cada parte: se siguen `cd` y `git -C`.
- Si la cadena crea o cambia de rama (`git switch -c`, `git checkout -b`, `git switch main`), las partes siguientes se evalúan en esa rama. Así `git switch -c feat/x && git commit` pasa.
- El texto entre comillas no se evalúa como comando (`echo "git push origin main"` pasa) y se ignoran las redirecciones (`2>&1`).
- `gh` llamado por ruta (`& "…\gh.exe" pr merge`) y las mutaciones `mergePullRequest` y `enablePullRequestAutoMerge` de `gh api graphql` también se frenan.

No cubre: comandos dentro de otro shell (`bash -c "…"`, `pwsh -c "…"`) ni `git push --all` o `--mirror`.

## 5. Skill `implementar`

```yaml
---
name: implementar
description: "Implementa un issue de GitHub de punta a punta con el flujo de codev. Uso: /codev:implementar <n>"
argument-hint: "<n>"
disable-model-invocation: true
---
```

El número del issue llega en `$ARGUMENTS`; si falta, la skill lo pide. La `description` va entre comillas porque contiene `: `. El estilo (§3) define cómo se cuenta cada paso.

1. Leé el `CLAUDE.md` del proyecto: sus reglas ganan sobre las de este flujo.
2. Leé el issue con sus etiquetas y comentarios (`gh issue view <n> --json title,state,labels,body,comments`), sus bloqueos (`gh api repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by`) y la doc que enlaza. Frená si tiene bloqueos abiertos, si tiene la etiqueta `decisión` o si contradice su doc. No se usa `--comments` porque, fuera de una terminal, `gh` muestra solo los comentarios.
3. Mostrá el plan como dice el estilo, con opciones si las hay, y esperá el OK.
4. Actualizá `main` y creá la rama `<tipo>/<n>-<slug>`.
5. Antes del código, pasá los Gherkin del issue al `.feature`, en la ruta que indique el `CLAUDE.md`. Si el issue no trae Gherkin, se saltea.
6. Implementá por pasos, con un aviso por paso.
7. Corré lint, typecheck y tests con los comandos del `CLAUDE.md`. Si algo falla, arreglalo o explicá por qué no.
8. Llamá a `codev:revisor`. Resolvé cada hallazgo o explicá por qué no. Si eso cambia código, volvé al paso 7.
9. Hacé commits convencionales, push de la rama y abrí el PR con la plantilla del repo y `Closes #<n>`. El título del PR también es un commit convencional con el número del issue, porque el squash lo deja como commit en `main`. Nunca mergees.
10. Cerrá con el informe del estilo, también en el PR.

Si el trabajo crece más de lo previsto, frená y proponé partir el issue en sub-issues.

## 6. Skill `proponer`

```yaml
---
name: proponer
description: Piensa una idea con Christian antes de que exista el issue, con 2 o 3 enfoques y una recomendación.
when_to_use: Cuando Christian dice «tengo una idea» o «qué te parece si…».
argument-hint: "<idea>"
---
```

Claude también puede usarla sola cuando Christian dice «tengo una idea» o «qué te parece si…»: por eso esas frases van en `when_to_use`, que se suma a la descripción en el listado de skills. No escribe código.

1. Entendé la idea. Si falta algo clave, hacé hasta 3 preguntas.
2. Mirá el repo y la doc del proyecto relacionada, sin leer todo.
3. Mostrá los enfoques en una tabla: Enfoque · Cómo · A favor · En contra · Esfuerzo (1 · 2 · 3 · 5 · 8) · Riesgo.
4. Recomendá uno, con el porqué, y decí qué falta decidir.
5. Si Christian elige uno, redactá el issue con la plantilla del repo: historia con Gherkin o tarea con «Listo cuando», link a la doc y fuera de alcance. Mostralo y crealo con `gh` solo con su OK.

## 7. Subagente `revisor`

```yaml
---
name: revisor
description: Revisa el diff de la rama contra su issue, el CLAUDE.md del proyecto y la Definition of Done. Usar antes de abrir un PR.
tools: Read, Glob, Grep, Bash
model: sonnet
---
```

Recibe el número del issue; si no se lo pasan, lo saca del nombre de la rama. Lee lo commiteado (`git diff main...HEAD`), lo que todavía no está commiteado (`git diff HEAD`, `git status --short` y los archivos nuevos) y el issue. Lee las dos cosas porque `implementar` lo llama antes de los commits (§5, pasos 8 y 9). Revisa:

- Que cada criterio del issue tenga código y test, y que exista el `.feature` si el issue trae Gherkin.
- Las convenciones y reglas del `CLAUDE.md` del proyecto (lo carga solo, como todo subagente).
- El alcance: cambios que el issue no pide.
- Secretos, datos personales y errores sin manejar.
- La Definition of Done del proyecto, donde la defina (`CLAUDE.md`, plantilla de PR o su doc). Si no la encuentra, lo dice.

Si el issue enlaza un archivo del mismo repo, lee la copia local: no tiene WebFetch. Solo usa Bash para leer (`git diff`, `git log`, `gh issue view`): no edita archivos ni hace commits. Devuelve una tabla y un veredicto, «Listo para PR» o «Corregir antes»:

| Severidad | Archivo:línea | Hallazgo | Sugerencia |
| --- | --- | --- | --- |
| Bloqueante · Importante · Menor | | | |

- **Bloqueante:** un criterio del issue sin cumplir, un secreto o dato personal, un error sin manejar que rompe algo o una regla del `CLAUDE.md` que no se respeta.
- **Importante:** conviene corregirlo en el mismo PR, pero no lo frena.
- **Menor:** un detalle o una mejora que puede quedar anotada.

El veredicto es «Corregir antes» si hay algún hallazgo Bloqueante; si no, «Listo para PR».

Los subagentes de un plugin no aceptan `hooks` ni `permissionMode`, así que la solo lectura depende de `tools` (sin Edit ni Write) y de sus instrucciones. Las guardas de §4 igual corren en el subagente.

Usa `sonnet` porque la tarea es acotada y cuesta menos. Se puede cambiar.

## 8. Skill `nuevo-proyecto`

```yaml
---
name: nuevo-proyecto
description: "Prepara un repo nuevo con el flujo de codev: plantillas, CLAUDE.md y protecciones de main. Uso: /codev:nuevo-proyecto"
disable-model-invocation: true
---
```

Prepara un repo vacío o recién creado con el flujo. Primero pregunta, todo junto:

- Nombre y descripción del proyecto, e idioma.
- Dónde vive la doc: Drive, Notion o el repo.
- El stack, si ya se sabe, y la carpeta de los `.feature`.

Después crea, en el primer commit si el repo está vacío o en una rama con PR si no:

- `.github/ISSUE_TEMPLATE/` (historia, tarea, bug, decisión y épica, y un `config.yml` sin issues en blanco y con el link a la doc) y `pull_request_template.md`.
- `.githooks/pre-push`, que activa en el clon con `git config core.hooksPath .githooks`.
- `docs/flujo-de-trabajo.md` y `docs/adr/0000-plantilla.md`.
- El `CLAUDE.md` base de §9.
- `.claude/settings.json` con codev activado y el `deny` de respaldo. «Activado» quiere decir `enabledPlugins` con `codev@bfchristian` y el catálogo `BFChristian/codev` en `extraKnownMarketplaces`, para que otra compu ofrezca instalarlo al abrir el repo.

Las plantillas salen de Inqüleados (`main`), generalizadas: sin links fijos a Drive ni nada propio de ese proyecto. Viven en `plantillas/` con la misma estructura que quedan en el repo nuevo. El `CLAUDE.md` base se llama `CLAUDE.base.md`, para que Claude Code no lo cargue como instrucciones al trabajar en codev, y la skill lo copia como `CLAUDE.md`. Lo que cambia de un proyecto a otro va en marcadores (`{{proyecto}}`, `{{doc}}`, `{{carpeta_features}}`…) que Claude completa al copiarlas. La tabla de marcadores está en el `SKILL.md`. `tests/nuevo-proyecto.test.mjs` verifica que estén todas las plantillas, que no quede nada de Inqüleados y que cada marcador esté en esa tabla.

- **Repo vacío:** el primer commit va en `main`, y la guarda de §4 lo deja pasar. El push no: lo hace Christian, porque el hook ya está activo. En PowerShell es `$env:ALLOW_MAIN_PUSH=1; git push -u origin main; Remove-Item Env:ALLOW_MAIN_PUSH`, y en bash, `ALLOW_MAIN_PUSH=1 git push -u origin main`.
- **Repo con commits:** la rama es `chore/flujo-codev` y el PR no lleva `Closes`, porque todavía no hay issues.

Termina con la lista de clics de la sección «Configuración inicial» de `docs/flujo-de-trabajo.md`, para que quede también en el proyecto:

- Tipos de issue.
- Etiquetas `decisión` y `bloqueado`.
- Project con sus columnas.
- Solo merge con squash, con el título y la descripción del PR como mensaje, y borrar la rama al mergear.
- Ruleset «Protect main», después del primer push si el repo empezó vacío.
- El hook en cada clon nuevo.

## 9. Flujo base y proyecto

| En codev (igual siempre) | En el `CLAUDE.md` del proyecto (puede variar) |
| --- | --- |
| Trabajar desde un issue, Definition of Ready y of Done | Contexto y etapa |
| Formato de rama, commit y PR | Áreas de commit (`web`, `api`, `db`…) |
| Los Gherkin del issue pasan a `.feature` | Carpeta de los `.feature` y herramientas de test |
| ADR para las decisiones técnicas | Dónde vive la doc y qué leer antes de codear |
| Nunca push a `main` ni merge (guardas) | Stack y comandos |
| Estilo, revisor, skills y plantillas | Reglas del dominio |

`CLAUDE.md` base de un proyecto:

```markdown
# <Proyecto> · reglas para Claude Code

## Contexto
## Antes de tocar código
## Flujo: el de codev, con estas diferencias
## Convenciones
## Stack
## Comandos
```

## 10. Cómo se prueba

- `claude plugin validate .` en la raíz valida el catálogo y el plugin.
- `node --test` corre los tests de las guardas y de `nuevo-proyecto`, en local y en CI. En CI, `claude plugin validate` usa una versión fija de Claude Code, que se sube a mano en `.github/workflows/ci.yml`.
- **Mientras se construye:** `claude plugin marketplace add <ruta-a-tu-clon-de-codev>` y `claude plugin install codev@bfchristian`. Con el catálogo en una ruta local, los cambios se cargan con `/reload-plugins`, sin subir la versión.
- **Ya estable:** `claude plugin marketplace remove bfchristian`, después `claude plugin marketplace add BFChristian/codev` y otra vez `install`. Los catálogos de terceros no se actualizan solos: hay que activar la actualización automática en `/plugin` → Marketplaces, o correr `claude plugin update codev@bfchristian`.
- Las guardas se prueban en un repo de prueba y no en Inqüleados, porque ahí el `deny` de `.claude/settings.json` frena antes que el hook.

## 11. Después

- Subagente `bdd`, cuando Inqüleados tenga el monorepo (#11 de ese repo).
- Mover la tarjeta del Project a In progress al crear la rama. Requiere `gh auth refresh -s project`.
- Medir lo que cuesta el plugin con `claude plugin details codev` y recortar descripciones si hace falta.

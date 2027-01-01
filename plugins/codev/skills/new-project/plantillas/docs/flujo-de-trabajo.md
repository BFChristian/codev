# Flujo de trabajo

Cómo se pasa de una idea a código en `main` en {{proyecto}}. Cada cambio tiene su issue, su rama y su PR.

## En corto

- **La doc** dice qué se hace y por qué; **el repo**, cómo se hace; **el issue** une las dos cosas.
- Sin issue no hay rama. Un PR por issue, con `Closes #n`. Merge con squash.
- Nadie hace push a `main`: lo frenan un ruleset de GitHub, un hook local y Claude Code.
- Las decisiones también son issues (etiqueta `decisión`) y se cierran registrando lo decidido.

## Herramientas

| Qué | Dónde |
| --- | --- |
| Backlog y tablero | GitHub Issues + Projects, en este repo |
| Producto, decisiones y arquitectura | {{doc}}: {{doc_url}} |
| Decisiones técnicas del repo | [`docs/adr/`](adr/) |
| Pensar una idea antes del issue | Claude Code: «tengo una idea…» |
| Programar | Claude Code con codev, una sesión por issue: «implementá el 12» |

## Tipos de issue

| Tipo | Para qué | Plantilla |
| --- | --- | --- |
| Epic | Un objetivo grande con sus sub-issues | Épica |
| Feature | Historia de usuario: algo que una persona puede hacer | Historia |
| Task | Trabajo técnico o de producto sin historia directa | Tarea · Decisión |
| Bug | Algo que no funciona como dicen su historia o su doc | Bug |

Los tipos se definen en la cuenta (Settings → Planning → Issue types) y valen para todos los repos.

## Etiquetas

| Etiqueta | Uso |
| --- | --- |
| `decisión` | Hay que decidir algo. Se cierra registrando lo decidido |
| `bloqueado` | Espera algo que no es un issue, como una respuesta externa. Si espera otro issue, se usa «Blocked by» |

## Campos, relaciones y tablero

- **Project «{{proyecto}}»** (plantilla Kanban): columnas Backlog → Ready → In progress → In review → Done.
- **Campos del Project:** `Priority` (P0 urgente · P1 alta · P2 normal) y `Estimate` en puntos (1 · 2 · 3 · 5 · 8).
- **Milestone:** la fase o la versión, si el proyecto las usa.
- **Relaciones:** sub-issues para épica → historias y tareas; «Blocked by» para las dependencias.

## Ciclo de un issue

| Columna | Cuándo | Automático |
| --- | --- | --- |
| **Backlog** | Se crea el issue con su plantilla | Sí: el issue entra solo al Project y queda en Backlog |
| **Ready** | Cumple la Definition of Ready | No: se mueve a mano |
| **In progress** | Se crea la rama | No: se mueve a mano |
| **In review** | Hay un PR abierto con `Closes #n` | Sí: vincular el PR mueve la tarjeta |
| **Done** | Se mergea el PR con squash | Sí: `Closes #n` cierra el issue y el Project lo mueve |

### Definition of Ready

- [ ] Criterios de aceptación en Gherkin (historias) o «Listo cuando» (tareas).
- [ ] Link a la doc, con la sección.
- [ ] Ningún «Blocked by» abierto ni decisión pendiente que lo frene.
- [ ] `Priority` y `Estimate` cargados en el Project. Si pasa de 5 puntos, se parte en sub-issues.

### Definition of Done

- [ ] Criterios cumplidos y cubiertos por tests unitarios, o listados en «Para probar afuera».
- [ ] Lint, typecheck y tests en verde, en local y en CI.
- [ ] Si cambió una decisión: la doc actualizada o un ADR nuevo.
- [ ] PR mergeado con squash y rama borrada.

## Ramas, commits y PR

```text
Rama:    <tipo>/<n>-<slug>             feat/12-alta-de-usuario
Commit:  <tipo>(<área>): <qué> (#n)    feat(web): formulario de alta (#12)
PR:      título = commit convencional  feat(web): alta de usuario (#12)
         cuerpo = plantilla, con «Closes #12»
```

- **Tipos:** `feat` · `fix` · `docs` · `refactor` · `test` · `chore` · `ci` · `build`.
- **Áreas:** las define el [`CLAUDE.md`](../CLAUDE.md).
- Un PR por issue. Si crece, se parte el issue.
- Merge siempre con squash: el título del PR queda como commit en `main`.
- El merge lo hace Christian. Claude Code abre el PR y no lo mergea.

## Tests y criterios de aceptación

- Los escenarios Gherkin de cada historia se cubren con tests unitarios, con el nombre del escenario en el test.
- Lo que solo se ve de punta a punta se prueba en otro repo: el PR lo lista en «Para probar afuera».
- Las herramientas de test dependen del stack y están en el [`CLAUDE.md`](../CLAUDE.md).

## Decisiones

- **De producto o alcance:** issue con la plantilla Decisión. Se comenta lo decidido con la fecha, se actualiza la doc y se cierra.
- **Técnicas del repo:** un ADR en [`docs/adr/`](adr/) (plantilla 0000), en el mismo PR que lo implementa.

## Vínculo con la doc

- Cada issue tiene una sección «Documentación» con el doc y la sección exacta.
- Si la doc vive fuera del repo, Claude Code la lee con el conector que corresponda. Si no puede, la pide.

## Protecciones de `main`

1. **Ruleset «Protect main»** (Settings del repo → Rules): exige PR para cambiar `main`, permite solo merge con squash, bloquea el force push y el borrado de `main`, y no tiene excepciones. En un repo privado, los rulesets necesitan GitHub Pro o un plan de organización. Cuando haya CI, se suma su check como obligatorio.
2. **Hook local** [`.githooks/pre-push`](../.githooks/pre-push): rechaza los push a `main` y a `master` antes de que salgan de tu compu. Se activa en cada clon con `git config core.hooksPath .githooks`.
3. **Claude Code:** las guardas de codev frenan el push a `main`, el force push, los commits en `main` y el merge de PR. [`.claude/settings.json`](../.claude/settings.json) suma un `deny` de respaldo.

## Cómo trabajar con Claude

Se le habla normal; no hace falta ningún comando.

| Qué le decís | Qué hace |
| --- | --- |
| «Tengo una idea…» o «¿qué te parece si…?» | Piensa la idea con 2 o 3 enfoques y redacta el issue, que crea solo con tu OK |
| «Agregá el login con Google» | Redacta el issue y espera tu OK. Después planifica, programa, prueba, revisa y abre el PR. Solo te frena si aparece una duda de negocio u otra decisión tuya |
| «Implementá el 12» | Lo mismo, desde un issue que ya existe. Si está completo, arranca directo |
| «Implementá el 12 de a bloques» | Te explica el plan y te muestra el diff de cada bloque, con tu OK antes del commit |
| «Sigamos con el 12» | Retoma un issue empezado, con lo que falta |

También están como comandos: `/codev:propose <idea>` y `/codev:implement <n>`.

[`.claude/settings.json`](../.claude/settings.json) activa codev en este repo. [`CLAUDE.md`](../CLAUDE.md) tiene las reglas propias del proyecto, que ganan sobre las de codev.

## Configuración inicial

Se hace una vez, desde GitHub. Claude no cambia la configuración del repo.

- [ ] **Tipos de issue** (Settings de la cuenta → Planning → Issue types): Feature, Task, Bug y Epic.
- [ ] **Etiquetas** (Issues → Labels): `decisión` y `bloqueado`.
- [ ] **Project «{{proyecto}}»** con la plantilla Kanban: columnas Backlog, Ready, In progress, In review y Done, y campos `Priority` y `Estimate`. En sus Workflows, activá «Auto-add to project» para este repo.
- [ ] **Merges** (Settings → General → Pull Requests): solo squash, con el título y la descripción del PR como mensaje, y borrar la rama al mergear.
- [ ] **Ruleset «Protect main»** (Settings → Rules → Rulesets), como en [Protecciones de `main`](#protecciones-de-main). Si el repo empezó vacío, después del primer push.
- [ ] **Hook local** en cada clon nuevo: `git config core.hooksPath .githooks`.

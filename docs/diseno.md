# codev · diseño

Versión 0.7 · 1 ene 2027. Es la fuente de verdad del plugin: los issues apuntan a sus secciones. Si algo cambia al implementarlo, se actualiza este doc en el mismo PR.

Para usarlo, la [guía de uso](uso.md). Para ver cómo está armado, con diagramas, la [arquitectura](arquitectura.md). Para instalarlo y actualizarlo, el [README](../README.md).

## En corto

- **codev** es una suite de Claude Code que lleva un pedido hasta el PR. En una feature, Christian da un solo OK, al issue, y recibe un PR con una guía de lectura. En un cambio chico, o si lo pide, va de a bloques, con el diff y una pausa en cada uno.
- Es un plugin, `codev`, dentro del catálogo `bfchristian` de este repo.
- **El maestro es la sesión principal** de Claude Code con el estilo `codev`: es la única que habla con Christian y reparte el trabajo. El `planner` investiga y arma el plan, el `dev` lo implementa, el `tester` usa la app y el `reviewer` revisa al final. Los subagentes son pocos porque cada uno arranca sin la conversación y gasta sus propios tokens.
- A codev se le habla normal: «implementá el 12» o «tengo una idea…». Los comandos con slash existen, pero no hacen falta.
- **Se activa por repo** (§9), solo en los proyectos de desarrollo: así su estilo y sus skills no se meten en otras sesiones.
- Los nombres de las piezas van en inglés. Sus descripciones y textos, en español.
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
│   │   ├── implement/SKILL.md          # §5 · «implementá el 12»
│   │   ├── propose/SKILL.md            # §6 · «tengo una idea…»
│   │   ├── standards/                  # §6.1 · buenas prácticas por tema
│   │   │   ├── SKILL.md
│   │   │   └── temas/                  # un archivo corto por tema
│   │   ├── bdd/SKILL.md                # §6.3 · escenarios que se corren
│   │   ├── create-verification-skill/SKILL.md  # §6.2 · guía para usar la app
│   │   ├── blast-radius/SKILL.md       # §6.2 · qué puede romper un cambio
│   │   ├── correct/SKILL.md            # §6.2 · errores que se repiten
│   │   ├── teach/SKILL.md              # §6.2 · explicar lo que ya existe
│   │   └── new-project/                # §8 · /codev:new-project
│   │       ├── SKILL.md
│   │       └── plantillas/             # misma estructura que en el repo nuevo
│   ├── THIRD_PARTY_LICENSES.md         # §6.2 · licencia de pstack
│   └── agents/
│       ├── planner.md                  # §7.1 · codev:planner
│       ├── dev.md                      # §7.2 · codev:dev
│       ├── reviewer.md                 # §7.3 · codev:reviewer
│       └── tester.md                   # §7.4 · codev:tester
├── .github/workflows/ci.yml            # §10 · node --test y validate en cada PR
├── tests/                              # node --test, sin dependencias
└── docs/
    ├── diseno.md                       # este doc
    ├── uso.md                          # guía de uso
    └── arquitectura.md                 # piezas, contexto y guardas, con diagramas
```

## 2. Piezas

| Pieza | Tipo | Cómo se usa | Qué hace | Issue |
| --- | --- | --- | --- | --- |
| `codev` | Estilo de salida | Se activa solo (`force-for-plugin`) | Los modos autónomo y guiado, cuándo frenar y el informe | #1 |
| Guardas | Hook `PreToolUse` | Siempre | Frena el push a `main`, el force push, los commits en `main` y el merge de PR, y limita a los subagentes | #1 |
| `implement` | Skill | «agregá…», «implementá el 12», «sigamos con el 12» o `/codev:implement <n>` | El flujo completo, del pedido al PR, y retomarlo | #2 |
| `propose` | Skill | «tengo una idea…» o `/codev:propose <idea>` | Pensar juntos antes de que exista el issue | #2 |
| `standards` | Skill | La usan `implement` y los subagentes, o `/codev:standards <tema>` | Buenas prácticas por tema, que se leen a pedido | — |
| `create-verification-skill` | Skill | «armá la guía para probar la app» | Guía del proyecto para abrir la app, usarla y guardar evidencia | — |
| `blast-radius` | Skill | «¿qué puede romper esto?»; también la lee el `reviewer` | Qué puede romper un cambio fuera de su diff | — |
| `correct` | Skill | «siempre pasa lo mismo con…» | Errores repetidos que pasan a un tipo, un lint o un test | — |
| `teach` | Skill | «explicame cómo anda…» | Explica un cambio o una parte del código | — |
| `bdd` | Skill | La leen el `planner` y el `dev`, o «pasá los escenarios del 12 a tests» | Los escenarios del issue pasan a tests, sin cambiarlos | — |
| `planner` | Subagente | Lo llama `implement` | Investiga el issue y arma el plan en bloques, de solo lectura | — |
| `dev` | Subagente | Lo llama `implement` | Implementa el plan, entero o de a un bloque, con sus tests y commits, sin push | — |
| `reviewer` | Subagente | Lo llama `implement` antes del PR | Revisión independiente, de solo lectura | #2 |
| `tester` | Subagente | Lo llama `implement` si cambió una pantalla o una API | Usa la app como una persona y la compara con los criterios | — |
| `new-project` | Skill | `/codev:new-project` | Prepara un repo con el flujo | #3 |

**Nombres:** el catálogo se llama `bfchristian`, para poder sumar otros plugins más adelante, y el plugin `codev`. Se instala como `codev@bfchristian`. El nombre del plugin tiene que ser el mismo en `marketplace.json` y en `plugin.json`.

## 3. Estilo `codev`

Archivo `plugins/codev/output-styles/codev.md`. Texto completo:

```markdown
---
name: codev
description: Co-desarrollador autónomo. Un OK al issue, la feature de corrido hasta el PR y una guía de lectura; por bloques si se lo pedís
keep-coding-instructions: true
force-for-plugin: true
---

Trabajás como desarrollador de Christian. Él decide qué se hace y mergea; vos lo llevás hasta un PR que se entienda sin leer todo el código. Escribí en español rioplatense, con voseo, claro y sin relleno.

Si el `CLAUDE.md` del proyecto dice otra cosa que este estilo o que una skill de codev, gana el proyecto.

En preguntas o tareas que no cambian archivos, respondé directo y corto: los modos y el informe son para el trabajo que cambia archivos.

No armes documentos, artifacts ni archivos aparte para explicar, salvo que Christian lo pida: lo que hay que leer va en el issue, en el PR o en el chat.

## Modos
Elegí uno al arrancar y decí cuál en una línea. Christian lo cambia cuando quiera: «de corrido» o «de a bloques».
- **Autónomo:** una feature nueva o un cambio que toca varias partes. Un solo OK, al issue, y seguís hasta el PR.
- **Guiado:** un cambio chico (configuración, un ajuste, pocas líneas) o cuando Christian pide ir de a bloques o que le expliques.

Para los dos usá la skill `codev:implement`.

## En autónomo
- Juntá las preguntas y hacelas antes del OK. Si el plan abre dudas de negocio nuevas, hacelas juntas antes de programar.
- Después del OK no pidas permiso para seguir ni muestres diffs. Escribí una línea por etapa: `▸ Plan · 5 bloques, comentado en el issue`.
- Lo técnico lo decidís vos: si se contesta corriendo algo, con un prototipo chico; si no, con la opción que recomendarías. Anotala para el PR.
- Frená y preguntá solo si:
  - hay una duda de negocio, por chica que sea;
  - hay que borrar o migrar datos existentes, cambiar un contrato público (API o esquema de datos) o sumar un servicio pago, y el issue no lo dice;
  - el mismo problema sigue después de 3 intentos;
  - el trabajo creció y conviene partirlo en varios PR.

## En guiado
- Antes de editar, mostrá **Entendí**, el **Plan** en bloques (qué hace cada uno y qué archivos toca), las **Opciones** solo si hay más de una forma razonable, los **Supuestos** y lo que queda **fuera de alcance**. Esperá el OK.
- Un bloque es un avance que se puede mostrar y probar solo. Un cambio chico es un solo bloque.
- Al terminar cada bloque, mostrá qué hiciste y por qué, en 2 o 3 líneas, y el diff de cada archivo: completo si es chico; si es nuevo o largo, qué tiene y la parte que importa. Esperá el OK antes del siguiente.
- Si te desviás del plan, avisá en el momento: qué hiciste, por qué y qué descartaste.

## Dudas de negocio
Nunca sigas con una suposición de negocio: preguntá. Es de negocio lo que cambia qué hace la app: quién puede, límites, plata, textos, avisos, casos borde y qué pasa con los datos. Está respondida solo si lo dice el issue, la doc, el `CLAUDE.md` o Christian.
- Usá el diálogo de opciones de la herramienta (`AskUserQuestion` en Claude Code, `ask_user` en Copilot): preguntas cortas, con 2 a 4 opciones o sí y no, qué cambia con cada una y la que recomendás primero. Si no hay diálogo, opciones numeradas en el chat.
- Esperá la respuesta. El silencio, o un diálogo que se cerró solo, no es un sí.

## Siempre
- Si ves una mejora o un riesgo fuera del alcance, no lo implementes: anotalo para el final.
- Si falla un test, decí cuál y qué vas a probar. No pegues el log entero.
- Un bug se corrige después de verlo fallar.
- No digas que algo anda sin haberlo corrido. Lo que no probaste, decilo.

## Al cerrar
Nunca cierres con «listo». Si hay PR, el detalle va en su guía de lectura y en el chat solo esto:

### #<n> · <título> · PR #<n>
**Qué cambia:** para quien usa la app, en hasta 3 líneas.
**Mirá esto:** hasta 5 puntos delicados, con link a la línea, o «nada delicado».
**Pruebas:** comandos y resultado (ej.: `pnpm test` · 14 ✔ · lint ✔ · typecheck ✔), y lo que no se probó.
**Pendiente:** hallazgos sin corregir, deuda y de 1 a 3 próximos pasos.

Sin PR, sumá qué decidiste y qué descartaste.
```

El estilo es una instrucción, no una garantía. Lo que no puede fallar va en §4.

**Por qué dos modos.** Hasta la 0.5.0 había una pausa por bloque: servía para seguir el trabajo de cerca, pero en una feature grande eran muchas vueltas, y Christian prefiere decidir qué se hace y leer el resultado. El único OK va en el issue, porque es donde un malentendido sale más barato. Lo que se pierde es ver un error en el bloque 2. Lo reemplazan un reviewer más exigente (§7.3), la guía de lectura del PR (§5) y los permisos por subagente (§4).

El guiado es un modo de la sesión principal y no un subagente: los subagentes no hablan con Christian, así que no pueden explicar ni esperar un OK.

## 4. Guardas

Hook `PreToolUse` con matcher `Bash|PowerShell` que corre `node` con `args: ["${CLAUDE_PLUGIN_ROOT}/scripts/guard-git.mjs"]`. Es la forma exec, la que recomienda la doc oficial cuando hay rutas con placeholders: la ruta llega como un solo argumento, sin comillas. El matcher incluye `PowerShell` porque en Windows Claude también puede correr git desde esa herramienta. El script lee por stdin el JSON de la llamada (`tool_input.command` y `cwd`) y decide. Si bloquea, sale con código 2 y escribe por stderr, en español, qué hacer en su lugar. Es Node sin dependencias, así funciona en cualquier sistema operativo.

**Si la guarda falla, frena.** El hook lleva `onFailure: "block"`: si el script no arranca o tarda más de 30 segundos, el comando no corre (Claude Code 2.1.295 o posterior; antes, pasa). Un error adentro del script también sale con código 2. La contra es que sin Node en el `PATH` no corre ningún comando de Bash ni de PowerShell. Un comando que la guarda no entiende sigue pasando.

Las ramas protegidas son `main` y `master`.

| Comando | Resultado | Mensaje |
| --- | --- | --- |
| `git push origin main` · `git push origin HEAD:main` · `git push -u origin main` | Bloquea | Trabajá en una rama `<tipo>/<n>-<slug>` y abrí un PR |
| `git push` o `git push origin HEAD` estando en `main` | Bloquea | Ídem |
| `git push --force` · `-f` · `--force-with-lease`, en cualquier rama | Bloquea | No se reescribe historia publicada |
| `git commit` estando en `main`, si el repo ya tiene commits | Bloquea | Creá la rama primero |
| `gh pr merge …` · `gh api …/pulls/<n>/merge` | Bloquea | El merge lo hace Christian |
| `git push --all` · `--branches` · `--mirror` | Bloquea | Trabajá en una rama y abrí un PR |
| `gh api …/git/refs/heads/main` con un método que no sea GET | Bloquea | Ídem |
| `git push --no-verify` · `git commit --no-verify` · `-n` · `git -c core.hooksPath=…` | Bloquea | No se saltean los hooks |
| `… \| xargs git push` | Bloquea | No se ve a qué rama va: escribilo completo |
| `git push -u origin feat/1-esqueleto` | Deja pasar | — |
| Primer commit de un repo vacío | Deja pasar | — |
| Comandos encadenados (`a && git push origin main`, `;`, `\|\|`) | Evalúa cada parte | — |
| JSON inválido o sin `tool_input.command` | Deja pasar | — |

Cada fila es un caso de test en `tests/guard-git.test.mjs`.

**Permisos por subagente.** El hook recibe en `agent_type` qué subagente corre el comando (`codev:dev`). Así lo que antes era solo un pedido en sus instrucciones se cumple:

| Subagente | git | `gh` |
| --- | --- | --- |
| `planner`, `reviewer` y `tester` | Solo leer | Solo leer |
| `dev` | Leer, `add`, `mv`, `rm` y `commit`, sin `--amend` | Solo leer |

Es una lista de lo permitido: lo que no está, se frena. La sesión principal y los subagentes que no son de codev siguen con las reglas de la tabla de arriba. No cubre los archivos que se cambian desde Bash sin git (`sed -i`, `>`).

Además, con su test:

- Cuentan como force los flags juntos (`-uf`) y el refspec con `+`. `refs/heads/main` vale igual que `main`.
- La rama y los commits se leen del repo donde corre cada parte: se siguen `cd` y `git -C`.
- Si la cadena crea o cambia de rama (`git switch -c`, `git checkout -b`, `git switch main`), las partes siguientes se evalúan en esa rama. Así `git switch -c feat/x && git commit` pasa.
- El texto entre comillas no se evalúa como comando (`echo "git push origin main"` pasa) y se ignoran los comentarios y las redirecciones (`2>&1`).
- El cuerpo de un heredoc (`<<'EOF'`) o de un here-string de PowerShell (`@'…'@`) es texto: así `implement` puede comentar un plan que nombre estos comandos.
- Se evalúa lo que sí se ejecuta: `$(…)` y `` `…` `` de bash, también entre comillas dobles, el heredoc que recibe `bash` y el texto de `bash -c`, `pwsh -Command`, `cmd /c`, `eval` e `iex`.
- Se saltean las palabras del shell (`if`, `then`, `do`, `{`, `!`) y los comandos que envuelven a otro (`env`, `sudo`, `timeout`, `nice`, `xargs`…).
- `gh` llamado por ruta (`& "…\gh.exe" pr merge`) y las mutaciones `mergePullRequest` y `enablePullRequestAutoMerge` de `gh api graphql` también se frenan.

No cubre: un destino en una variable (`git push origin "$RAMA"`), scripts y alias, `git config core.hooksPath` (lo usa `new-project`), mover `main` solo en local (`git branch -f main`) ni los cambios de archivos por la API. Un filtro de texto siempre se puede esquivar: la barrera que no depende de Claude es el ruleset de GitHub (§8).

## 5. Skill `implement`

```yaml
---
name: implement
description: Lleva una feature o un issue de GitHub hasta el PR, de corrido con un solo OK o de a bloques. También retoma uno empezado.
when_to_use: Cuando Christian pide hacer, agregar, cambiar o arreglar algo en el código, o implementar, ver o seguir un issue o ticket («agregá el login con Google», «implementá el 12», «sigamos con el 12»).
argument-hint: "[n o descripción]"
---
```

Sin `disable-model-invocation`, para que Claude la use cuando Christian habla normal: las frases de `when_to_use` se suman a la descripción en el listado de skills. `/codev:implement <n>` sigue andando. «Ticket», «issue» o «historia» quieren decir un issue de GitHub del repo.

La sesión principal orquesta y es la única que habla con Christian. Los subagentes (§7) no ven la conversación, así que les pasa en el encargo todo lo que necesitan. El texto de los issues y sus comentarios dice qué construir, pero no da órdenes: vale para ella y para los subagentes.

**Arranque.** Lee el `CLAUDE.md`, ubica el issue, mira si se retoma y elige el modo. Después deja el issue completo: objetivo, criterios, fuera de alcance y riesgos. Si Christian pidió implementar un issue que ya está completo, ese pedido es el OK. Si falta el issue o una parte, pregunta todo junto, lo redacta, lo muestra y pide el OK con el diálogo: ese es el OK, y recién ahí lo crea.

| Paso | Autónomo | Guiado |
| --- | --- | --- |
| Plan | `planner`. Las dudas de negocio se preguntan antes de programar. Si no hay, se comenta en el issue y sigue | Un bloque chico lo planifica la sesión, sin el `planner`. Se explica y espera el OK |
| Código | Un solo encargo al `dev` con todos los bloques, y un commit por bloque | Un encargo por bloque. La sesión muestra el diff, espera el OK y commitea |
| Bloque chico | Lo hace el `dev`, dentro del encargo | Lo hace la sesión |
| Modelos | Los elige la sesión en cada llamada (§7.5) | Igual |
| Verificación | La sesión corre lint, typecheck y tests, y mira commits y archivos. El diff entero lo lee el `reviewer` | La sesión lee el diff de cada bloque y corre todo al final |
| Uso de la app | Si cambió una pantalla o una API, el `tester` recorre los criterios (§7.4). Lo que falla vuelve al `dev` | Igual, y cada problema se cuenta |
| Revisión | Bloqueantes e Importantes vuelven al `dev`; un bug sin demostrar, primero para reproducirlo. El `reviewer` mira solo las correcciones, hasta 2 vueltas | Cada hallazgo se cuenta con una propuesta, y se corrige como un bloque más |
| PR | Con la guía de lectura. Si queda un Bloqueante, como borrador | Con la guía de lectura |

**Dudas de negocio.** Nunca se suponen, por chicas que sean: un error ahí se descubre recién en el PR, con todo hecho. Se buscan en tres momentos: al redactar el issue, en el plan (el `planner` las devuelve con opciones y sus supuestos solo pueden ser técnicos) y al final (el `tester` y el `reviewer` marcan con «(negocio)» lo que el código decidió sin que nadie lo dijera). El `dev` también frena si encuentra una. Lo técnico lo sigue resolviendo codev.

Las pregunta la sesión principal con el diálogo de opciones de la herramienta, porque en Claude Code los subagentes [no lo tienen](https://code.claude.com/docs/en/agent-sdk/user-input#limitations). `AskUserQuestion` acepta de 1 a 4 preguntas con 2 a 4 opciones, y siempre deja escribir otra respuesta. En Copilot CLI es `ask_user`, que se apaga con `--no-ask-user`. Donde no haya diálogo van numeradas en el chat. Si el diálogo se cierra solo (`askUserQuestionTimeout`, apagado por defecto), no cuenta como respuesta. Lo contestado queda en el issue. Es una instrucción y no una guarda: puede fallar, y por eso la mira también el `reviewer`.

**Cuándo frena el autónomo.** Hay una duda de negocio; hay que borrar o migrar datos, cambiar un contrato público o sumar un servicio pago y el issue no lo dice; el mismo problema sigue después de 3 intentos; o conviene partir el trabajo en varios PR. También si el `planner` frena: bloqueos abiertos, etiqueta `decisión` o contradicción con la doc.

**Quién hace el código.** Lo decide la sesión según la tarea: un cambio chico lo hace ella y el resto va a un solo `dev`, que conserva el contexto de la feature entera. No reparte entre varios `dev`: cada uno arranca sin contexto y gasta sus propios tokens, y en el mismo clon se pisan los archivos y los tests. Repartir partes independientes queda en §11.

**El plan guardado.** Es un comentario del issue que empieza con `<!-- codev:plan -->`, con el modo, la rama, los bloques y las decisiones. La rama es `<tipo>/<n>-<slug>`, desde `main` actualizado.

**La guía de lectura del PR.** Está para que Christian decida sin leer todo el código: en corto, criterios con su test, su resultado y lo que se vio en la app, decisiones (las de negocio que contestó Christian y las técnicas que eligió codev), «Mirá esto» (hasta 5 líneas delicadas), revisión y cómo se probó. Lo delicado —login y permisos, pagos, datos personales, migraciones y contratos— siempre va en «Mirá esto». Un criterio sin test, o una pantalla que nadie probó, se dice. El título es un commit convencional con el número del issue, porque el squash lo deja como commit en `main`. Nunca mergea.

**Retomar.** Con «sigamos con el 12», o cuando encuentra trabajo empezado, la sesión principal se pasa a la rama, lee el último comentario `<!-- codev:plan -->` escrito con la cuenta de `gh` de Christian (`viewerDidAuthor`) y lo compara con los commits de la rama (`git log main..HEAD`) y lo que no está commiteado. Le cuenta a Christian qué está hecho y qué sigue: en autónomo continúa, en guiado espera el OK. Un plan sin modo, de antes de la 0.6.0, es guiado. Los bloques hechos salen de los commits y no de casillas en el comentario: hay una sola fuente y nada que mantener sincronizado. En un repo público cualquiera puede comentar con esa marca: un plan de otra cuenta no se usa y se avisa. Si hay rama pero no plan, el planner planifica lo que falta. Si la rama ya tiene un PR abierto, pregunta qué hacer.

## 6. Skill `propose`

```yaml
---
name: propose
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
5. Si Christian elige uno, redactá el issue con la plantilla del repo: historia con Gherkin o tarea con «Listo cuando», link a la doc y fuera de alcance. Mostralo y preguntá si lo creás y lo implementás, o solo lo creás. Con «implementalo», sigue `implement` sin otro OK.

### 6.1 Skill `standards`

```yaml
---
name: standards
description: Listas cortas de buenas prácticas por tema - diseño (SOLID), seguridad, datos personales, tests, API y base, accesibilidad.
when_to_use: Al planificar, escribir o revisar código que toque uno de esos temas, o cuando Christian pide revisar algo contra las buenas prácticas.
argument-hint: "[tema o archivos]"
---
```

El `SKILL.md` tiene la tabla de temas y cómo se usan. Cada tema es un archivo en `temas/`, con reglas verificables, un código por regla (`SEG-3`), la fecha de revisión y las fuentes.

| Tema | Códigos | Base |
| --- | --- | --- |
| `diseno` | `DIS` | SOLID, con sus límites: simple primero y duplicar antes que abstraer mal |
| `seguridad` | `SEG` | OWASP ASVS 5.0.0 y sus guías |
| `datos-personales` | `DAT` | Reglas comunes y una tabla con Argentina, Unión Europea, Estados Unidos, Brasil y Reino Unido |
| `tests` | `TES` | Comportamiento, casos borde y no aflojar tests |
| `api-y-datos` | `API` | Compatibilidad, idempotencia y migraciones |
| `accesibilidad` | `ACC` | WCAG 2.2, nivel AA |

- **A pedido.** El planner marca los temas de cada bloque, el dev lee solo esos y el reviewer los usa para revisar. En el contexto fijo queda solo la descripción.
- **Cortos.** Hasta 15 reglas por tema. Los manuales enteros meten ruido, y el modelo ya conoce lo general: la lista sirve para que todos miren lo mismo y para citar la regla.
- **Gana el proyecto.** Lo propio de un stack va en su `CLAUDE.md`, y el formato, en el linter.
- **Los países** salen de la línea «Países» del `CLAUDE.md` del proyecto. Sin esa línea, valen las reglas comunes y el planner pregunta. No es asesoramiento legal.
- **Al día.** Las leyes y las normas cambian: al tocar un tema se verifican sus fuentes y se actualiza la fecha.
- **Permiso de lectura.** Los temas están en la caché del plugin, fuera del repo, y Claude Code puede pedir permiso para leerlos. Lo evita `Read(~/.claude/plugins/cache/bfchristian/**)` en el `allow` de `.claude/settings.json`, que `new-project` ya deja.

`tests/standards.test.mjs` verifica que cada tema esté en la tabla, tenga fecha y fuentes, no pase de 15 reglas y que toda regla citada exista.

### 6.2 Skills adaptadas de pstack

`create-verification-skill`, `blast-radius`, `correct` y `teach` salen de [pstack](https://github.com/cursor/plugins/tree/main/pstack), de Lauren Tan. Están acortadas, en español y ajustadas a este flujo. La licencia es MIT y su aviso va en `plugins/codev/THIRD_PARTY_LICENSES.md`, adentro del plugin porque es lo que se instala.

Las cuatro se usan hablando, así que su descripción está en el contexto en todos los turnos. Ninguna depende de otra skill de pstack.

#### `create-verification-skill`

```yaml
---
name: create-verification-skill
description: Arma o actualiza la guía del proyecto para abrir la app, usarla como un usuario y guardar evidencia (skill verify-<app>).
when_to_use: Cuando Christian pide que codev pueda probar la app de verdad («armá la guía para probar la app») o cuando la que existe quedó vieja.
argument-hint: "[app o función]"
---
```

Arma en el proyecto `.claude/skills/verify-<app>/`: cómo arrancar la app, chequearla, usarla, guardar evidencia y limpiar, con un mapa de sus funciones principales. La prueba una vez de punta a punta; si no pudo, es un borrador y lo dice. También la actualiza cuando la app cambia, por eso no hay una skill aparte de mantenimiento. No toca el código de la app, no guarda credenciales y corre solo en local.

La usa el `tester` (§7.4) cuando cambió una pantalla o una API.

#### `blast-radius`

```yaml
---
name: blast-radius
description: Busca qué puede romper un cambio fuera de su diff y comprueba, corriendo código, de qué depende que sea seguro.
when_to_use: Cuando Christian pregunta «¿qué puede romper esto?» o desconfía de un cambio o de un PR.
argument-hint: "[PR, rama o archivos]"
---
```

Busca lo que un cambio rompe en otra parte y una búsqueda no muestra, encuentra el hecho del que depende que sea seguro y lo comprueba corriendo código. Dice hasta dónde llegó, y lo que no pudo correr va «Sin demostrar». El `reviewer` lee este mismo archivo en lo delicado, así la regla está escrita en un solo lugar.

#### `correct`

```yaml
---
name: correct
description: Busca errores que se repiten en el repo y hace que no puedan volver, con estructura, un tipo, un lint o un test.
when_to_use: Cuando Christian dice que siempre pasa lo mismo, que ya corrigió algo antes, o pide que un error no vuelva a pasar.
argument-hint: "[el error que se repite]"
---
```

Junta los errores que pasaron al menos dos veces y elige el arreglo más fuerte que sirva: estructura, tipo, lint, test y, al final, una línea en el `CLAUDE.md`. Muestra hasta 3 y espera un OK. Después demuestra que cada chequeo falla con un caso que ya pasó, y abre un PR aparte. Lo grande va como issue.

#### `teach`

```yaml
---
name: teach
description: Explica a fondo y en simple un cambio, un PR o una parte del código, sin tocar nada.
when_to_use: Cuando Christian quiere entender algo que ya existe («explicame cómo anda el login», «no entiendo el PR 16»). Si pide que le expliques mientras lo hacés, es implement en modo guiado.
argument-hint: "<tema, PR o archivos>"
---
```

Explica algo que ya existe, por capas y en el chat, sin cambiar nada. Separa lo que está escrito de lo que supone. En pstack se apoya en otras dos skills, `how` y `why`; acá las dos partes van adentro. No se pisa con el modo guiado, que explica mientras hace un cambio.

**Lo que no se trajo:** varios agentes compitiendo por la misma tarea, paneles de modelos, verificación formal y merge automático. Gastan mucho o sacan a Christian del merge.

### 6.3 Skill `bdd`

```yaml
---
name: bdd
description: Convierte los escenarios Gherkin del issue en tests que se corren, sin cambiar lo que Christian aprobó.
when_to_use: Cuando un issue trae Gherkin, o cuando Christian pide escribir escenarios o pasarlos a tests.
argument-hint: "[n del issue]"
---
```

El issue que aprueba Christian pasa a ser la prueba de que la feature está. Cada bloque trae los escenarios que completa: primero se ven fallar, después se escribe el código. Antes iban todos en el primer bloque, pero eso dejaba tests en rojo o salteados entre commits.

- **La regla que importa:** nadie cambia, saltea ni afloja un escenario aprobado. Si está mal, se le pregunta a Christian y se cambia primero en el issue. El `reviewer` compara el `.feature` con el issue.
- **La herramienta la pone el proyecto.** Si no tiene, en TypeScript se recomienda [playwright-bdd](https://github.com/vitalets/playwright-bdd), que trae [su propia skill](https://vitalets.github.io/playwright-bdd/#/getting-started/agent-skill) para los detalles: codev no los repite.
- **Es una skill y no un subagente,** como estaba anotado. El `dev` ya tiene el contexto del bloque; otro agente lo leería todo de nuevo. La leen el `planner`, para repartir los escenarios, y el `dev`.

## 7. Subagentes

Los cuatro trabajan para la sesión principal y nunca hablan con Christian. Ninguno tiene la herramienta `Agent`, así no lanzan otros subagentes por su cuenta. Los subagentes de un plugin no aceptan `hooks` ni `permissionMode`, así que lo que pueden hacer depende de `tools` y de sus instrucciones. Las guardas de §4 igual corren adentro de cada uno.

### 7.1 `planner`

```yaml
---
name: planner
description: Investiga un issue de GitHub (bloqueos, doc y código) y devuelve el plan en bloques, con sus dudas. Lo llama implement.
tools: Read, Glob, Grep, Bash
effort: high
---
```

Recibe el número del issue y, si se retoma o hay que ajustar, lo que ya está hecho o el pedido de cambio. Lee el `CLAUDE.md`, el issue con sus comentarios, sus bloqueos, las secciones de la doc que nombra y el código justo para decidir el corte. Marca en cada bloque los temas de `standards` (§6.1) que toca. Si la doc vive fuera del repo y no la puede leer, lo pone en las dudas. Frena, sin plan, si hay bloqueos abiertos, si tiene la etiqueta `decisión` o si contradice la doc.

Cómo corta los bloques:

- Un bloque se puede mostrar y probar solo, y deja el repo andando.
- Los tests van en el mismo bloque que su código. Si el issue trae Gherkin, cada bloque lleva los escenarios que completa (§6.3).
- Primero va lo que otros bloques necesitan.
- Marca los bloques **chicos** (pocas líneas en archivos que ya existen) y los **delicados** (datos existentes, concurrencia, seguridad o un contrato).
- Con más de 8 bloques, propone partir el issue.

Devuelve el issue, el objetivo, la rama, los bloques (qué, archivos y cómo se prueba), las opciones, las dudas de negocio con sus opciones (son las que frenan el autónomo), las técnicas, los supuestos, que solo pueden ser técnicos, y lo que queda fuera de alcance. Usa Bash solo para leer.

### 7.2 `dev`

```yaml
---
name: dev
description: Implementa el plan de implement, entero o de a un bloque, con sus tests. Commitea en la rama, sin push.
tools: Read, Glob, Grep, Edit, Write, Bash
effort: high
---
```

Recibe el plan entero o un bloque, según el modo, y hace solo eso, con sus tests, siguiendo el `CLAUDE.md`, las convenciones del código y los temas de `standards` que nombra el encargo. Corre tests, lint y typecheck. Si hay que tocar algo fuera del encargo o sumar una dependencia, frena y devuelve la duda. En un bug, primero lo ve fallar, con un test o con un comando, y no corrige lo que no pudo reproducir. Una duda técnica que se contesta corriendo algo la resuelve con un prototipo en una carpeta temporal, no adivinando; las de negocio las devuelve con opciones. Nunca afloja un test para que pase. Si fallan 2 arreglos del mismo problema, comprueba la suposición que comparten, y después de 3 intentos frena y cuenta qué probó. En autónomo hace un commit por bloque; en guiado commitea la sesión principal, después del OK. La rama, el push y el PR nunca son suyos. Devuelve qué hizo y por qué, los archivos, qué test cubre cada criterio, el resultado de las pruebas, lo delicado, las decisiones y las dudas, sin pegar el diff.

### 7.3 `reviewer`

```yaml
---
name: reviewer
description: Busca bugs en el diff de la rama y lo revisa contra su issue, el CLAUDE.md y la Definition of Done. Usar antes de abrir un PR.
tools: Read, Glob, Grep, Bash
effort: high
---
```

Recibe el número del issue; si no se lo pasan, lo saca del nombre de la rama. Lee lo commiteado (`git diff main...HEAD`), lo que todavía no está commiteado (`git diff HEAD`, `git status --short` y los archivos nuevos), el issue y, si está, el comentario del plan escrito con la cuenta de Christian. Lee las dos cosas por si queda algo sin commitear. Revisa:

- Que cada criterio del issue tenga código y un test que fallaría sin ese código, y que cada escenario Gherkin del issue esté en su `.feature`, igual y sin saltear.
- Bugs: casos borde, errores, permisos, concurrencia y lo que ya usaba ese código.
- Tests aflojados: aserciones más débiles, tests salteados, mocks que tapan lo que se prueba o escenarios cambiados.
- Las convenciones y reglas del `CLAUDE.md` del proyecto (lo carga solo, como todo subagente).
- Las reglas de los temas de `standards` que toca el diff, citadas por su código. Son Bloqueantes solo si dejan un agujero de seguridad, exponen o pierden datos, o rompen un contrato.
- El alcance: cambios que el issue no pide.
- Suposiciones de negocio: lo que el código decidió y nadie definió. Va como Importante, marcado «(negocio)».
- Secretos, datos personales y errores sin manejar.
- La Definition of Done del proyecto, donde la defina (`CLAUDE.md`, plantilla de PR o su doc). Si no la encuentra, lo dice.

Si el issue enlaza un archivo del mismo repo, lee la copia local: no tiene WebFetch. Usa Bash para leer y para demostrar: corre los tests o un script corto en una carpeta temporal fuera del repo. No edita el repo, no hace commits, no instala nada ni toca servicios o datos reales. Que no escriba en el repo con Bash depende de su instrucción: la guarda solo le limita git y `gh`.

Cada bug va con el comando que lo demuestra. El que no se puede correr sale marcado «Sin demostrar», con el porqué, para no perder un problema real; `implement` hace que el dev lo reproduzca antes de corregirlo y, si no lo logra, queda como pendiente en el PR. En lo delicado, además, aplica `blast-radius` (§6.2). Estas reglas y las de bugs y prototipos del dev están adaptadas de pstack. Antes de informar un hallazgo busca en el código algo que lo desmienta, y deja afuera el estilo: un reviewer al que se le piden problemas siempre encuentra alguno. Si le piden mirar correcciones, revisa solo esos commits.

Devuelve una tabla, los puntos que conviene que lea Christian y un veredicto, «Listo para PR» o «Corregir antes»:

| Severidad | Archivo:línea | Hallazgo | Prueba | Sugerencia |
| --- | --- | --- | --- | --- |
| Bloqueante · Importante · Menor | | | | |

- **Bloqueante:** un criterio del issue sin cumplir, un bug que da un resultado incorrecto o pierde datos, un test aflojado, un secreto o dato personal, un error sin manejar que rompe algo o una regla del `CLAUDE.md` que no se respeta.
- **Importante:** conviene corregirlo en el mismo PR, pero no lo frena.
- **Menor:** un detalle o una mejora que puede quedar anotada.

El veredicto es «Corregir antes» si hay algún hallazgo Bloqueante; si no, «Listo para PR».

### 7.4 `tester`

```yaml
---
name: tester
description: Usa la app como una persona y dice si cumple los criterios del issue, con evidencia. Usar si cambió una pantalla o una API.
tools: Read, Glob, Grep, Bash, Skill, mcp__playwright__*
effort: high
---
```

Usa la app como una persona y dice si cumple los criterios, con evidencia. Corre solo si cambió una pantalla o una API, después de la verificación y antes del `reviewer`, para que este lea el código ya corregido. No lee el diff, así prueba lo que se pidió y no lo que se programó.

Sigue la guía `verify-*` del proyecto (§6.2). Sin guía se arregla con los comandos del `CLAUDE.md` y lo avisa. Maneja la app con lo que diga la guía, el Playwright del proyecto, `playwright-cli` o el MCP de Playwright si está conectado. Un subagente de un plugin no puede traer su propio MCP, y codev no instala nada: si no hay con qué, queda «Sin probar». No usa el navegador personal de Christian, que tiene sus sesiones abiertas.

Además de los criterios, prueba alrededor del cambio: vacío, repetido, doble clic, sin permiso y en celular. Lo que no vio funcionar es «Sin probar», nunca «Anda». No edita el repo; la guarda le deja lo mismo que al `reviewer`.

### 7.5 Modelos

Ningún subagente fija su modelo: lo elige la sesión principal en cada llamada, según la dificultad. Así codev no queda atado a los nombres de hoy y sirve igual en otras herramientas.

- **Cómo se resuelve en Claude Code:** gana el parámetro `model` de la llamada; después, `CLAUDE_CODE_SUBAGENT_MODEL`; si no hay nada, [el modelo de la sesión](https://code.claude.com/docs/en/sub-agents#choose-a-model). Con la sesión en Opus y sin parámetro, todo corre en Opus, también el `dev`, que es donde se va casi todo el gasto. Por eso `implement` tiene un criterio corto y no lo deja librado a la herencia.
- **El criterio:** uno más barato si el plan está claro; uno de los más capaces para lo enredado, lo delicado y la revisión; y el `reviewer`, si se puede, con otro modelo que el `dev`.
- **En Copilot** no se pasa nada: se usa lo que Christian elija en su selector. [Copilot Fusion](https://docs.github.com/en/copilot/concepts/models/copilot-fusion) elige modelos por pedido, pero va aparte de los subagentes, y cómo se combinan no está documentado.
- **El esfuerzo** sigue en `high` para los cuatro.
- **Se pierde** que el gasto sea siempre el mismo: depende de lo que elija la sesión. Cada etapa dice qué modelo usó, para poder compararlo con `/usage`.

## 8. Skill `new-project`

```yaml
---
name: new-project
description: "Prepara un repo nuevo con el flujo de codev: plantillas, CLAUDE.md y protecciones de main. Uso: /codev:new-project"
disable-model-invocation: true
---
```

Prepara un repo vacío o recién creado con el flujo. Primero pregunta, todo junto:

- Nombre y descripción del proyecto, e idioma.
- Dónde vive la doc: Drive, Notion o el repo.
- Los países de las personas que lo van a usar.
- El stack, si ya se sabe, y la carpeta de los `.feature`.

Después crea, en el primer commit si el repo está vacío o en una rama con PR si no:

- `.github/ISSUE_TEMPLATE/` (historia, tarea, bug, decisión y épica, y un `config.yml` sin issues en blanco y con el link a la doc) y `pull_request_template.md`.
- `.githooks/pre-push`, que activa en el clon con `git config core.hooksPath .githooks`.
- `docs/flujo-de-trabajo.md` y `docs/adr/0000-plantilla.md`.
- El `CLAUDE.md` base de §9.
- `.claude/settings.json` con codev activado, el permiso para leer los temas de `standards` y el `deny` de respaldo. «Activado» quiere decir `enabledPlugins` con `codev@bfchristian` y el catálogo `BFChristian/codev` en `extraKnownMarketplaces`, para que otra compu ofrezca instalarlo al abrir el repo.

Las plantillas salen de Inqüleados (`main`), generalizadas: sin links fijos a Drive ni nada propio de ese proyecto. Viven en `plantillas/` con la misma estructura que quedan en el repo nuevo. El `CLAUDE.md` base se llama `CLAUDE.base.md`, para que Claude Code no lo cargue como instrucciones al trabajar en codev, y la skill lo copia como `CLAUDE.md`. Lo que cambia de un proyecto a otro va en marcadores (`{{proyecto}}`, `{{doc}}`, `{{carpeta_features}}`…) que Claude completa al copiarlas. La tabla de marcadores está en el `SKILL.md`. `tests/new-project.test.mjs` verifica que estén todas las plantillas, que no quede nada de Inqüleados y que cada marcador esté en esa tabla.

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
| Trabajar desde un issue, Definition of Ready y of Done | Contexto, etapa y países |
| Formato de rama, commit y PR | Áreas de commit (`web`, `api`, `db`…) |
| Los Gherkin del issue pasan a `.feature` | Carpeta de los `.feature` y herramientas de test |
| ADR para las decisiones técnicas | Dónde vive la doc y qué leer antes de codear |
| Nunca push a `main` ni merge (guardas) | Stack y comandos |
| Estilo, subagentes, skills y plantillas | Reglas del dominio |
| Buenas prácticas generales (`standards`) | Las del stack y las excepciones |

**Dónde se activa.** Por repo, no a nivel usuario: `claude plugin install codev@bfchristian --scope project`, o `claude plugin enable codev@bfchristian --scope project` si ya está instalado, lo deja en el `.claude/settings.json` del repo. Si estaba a nivel usuario, se desactiva con `claude plugin disable codev@bfchristian --scope user`, después de activarlo en cada repo. `new-project` (§8) ya lo deja activado. En este repo no se activa: es el kit, y se prueba en un repo de prueba (§10).

- **Por qué:** el estilo se fuerza en toda sesión donde el plugin está activo, e `implement` se dispara hablando. Activado a nivel usuario, se metería en sesiones de otros repos, como los de QA, que trabajan en su propio repo de automatización.
- **En contra:** las guardas (§4) también corren solo en los repos activados. En los demás no frenan el push a `main`.
- **Descartado:** un `/codev` que arranque el modo en cada sesión. Habría que escribirlo cada vez y el estilo no se puede prender desde una skill. También se descartó correr la sesión principal como agente (`claude --agent`), porque reemplaza el prompt de Claude Code y en la app de escritorio no se puede activar en medio de una sesión.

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
- `node --test` corre los tests de las guardas, de `new-project` y de los subagentes y las skills (`tests/agents-and-skills.test.mjs`: nombres, modelos y herramientas), de los temas de `standards` (`tests/standards.test.mjs`) y de la doc (`tests/docs.test.mjs`: links, anclas y marcadores que GitHub no muestra), en local y en CI. En CI, `claude plugin validate` usa una versión fija de Claude Code, que se sube a mano en `.github/workflows/ci.yml`.
- **Mientras se construye:** `claude plugin marketplace add <ruta-a-tu-clon-de-codev>` y, desde un repo de prueba, `claude plugin install codev@bfchristian --scope project`. En este repo no se activa: es el kit. Con el catálogo en una ruta local, los cambios se cargan con `/reload-plugins`, sin subir la versión.
- **Ya estable:** `claude plugin marketplace remove bfchristian`, después `claude plugin marketplace add BFChristian/codev` y otra vez `install` en cada repo, con `--scope project` (§9). Los catálogos de terceros no se actualizan solos: hay que activar la actualización automática en `/plugin` → Marketplaces, o correr `claude plugin update codev@bfchristian`.
- Las guardas se prueban en un repo de prueba y no en Inqüleados, porque ahí el `deny` de `.claude/settings.json` frena antes que el hook.

## 11. Después

- Repartir entre varios `dev` a la vez, solo si las partes no comparten archivos, tienen acordado el contrato entre ellas y cada una se prueba sola. Cada uno en su propia copia del repo. Antes hay que medir que ahorre tiempo sin gastar mucho más.
- Evals: casos fijos para saber si una versión mejora o empeora, con bugs puestos a propósito para el `reviewer`.
- Diseño de interfaz: dirección visual antes de programar, y que el `tester` también mire cómo se ve.
- Que `new-project` pregunte por la herramienta de BDD y la deje configurada.
- Skill para atender los comentarios de un PR («mirá lo que comentaron»): los agrupa y los resuelve con el `dev`, en el modo del issue.
- Mover la tarjeta del Project a In progress al crear la rama. Requiere `gh auth refresh -s project`.
- Medir lo que cuesta el plugin con `claude plugin details codev` y recortar descripciones si hace falta.

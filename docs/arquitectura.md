# codev · arquitectura

Cómo está armado codev por dentro: qué piezas tiene, quién llama a quién, qué ocupa contexto y cómo deciden las guardas. Para usarlo, mirá la [guía de uso](uso.md). El texto completo de cada pieza y el porqué de cada decisión están en el [diseño](diseno.md), que es la fuente de verdad.

## Quién llama a quién

```mermaid
flowchart TB
    C(["Christian"])
    subgraph SP["Sesión principal"]
        direction LR
        ST["Estilo codev"]
        IM["implement"]
        PR["propose"]
        NP["new-project"]
        SD["standards"]
        BD["bdd"]
        PS["create-verification-skill · blast-radius<br/>correct · teach"]
    end
    PL["planner<br/>solo lectura"]
    DV["dev<br/>edita y commitea"]
    TS["tester<br/>usa la app"]
    RV["reviewer<br/>no edita el repo"]
    HK{{"Guardas"}}
    GH[("GitHub")]

    C <-->|"chat"| SP
    IM -->|"pide el plan"| PL
    IM -->|"encarga el plan o un bloque"| DV
    IM -->|"si cambió una pantalla o una API"| TS
    IM -->|"pide la revisión"| RV
    IM -.->|"si no hay issue"| PR
    SP -->|"Bash o PowerShell"| HK
    PL -->|"Bash"| HK
    DV -->|"Bash"| HK
    TS -->|"Bash"| HK
    RV -->|"Bash"| HK
    HK -->|"git y gh que pasan"| GH
```

- **La sesión principal es el maestro.** Es la única que habla con Christian: usa las skills, reparte el trabajo, verifica lo que vuelve y hace la rama, el push y el PR.
- **Las preguntas las hace ella,** con el diálogo de opciones. Si un subagente tiene una duda de negocio, se la devuelve.
- **Los subagentes trabajan para ella** y nunca hablan con Christian. Ninguno tiene la herramienta `Agent`, así que no lanzan otros subagentes.
- **Las guardas miran cada comando** de Bash o PowerShell, también los que corren los subagentes, y frenan los que rompen una regla de git. A los subagentes de codev les dejan menos: solo leer, y al `dev` también commitear.
- **`implement` es la única skill que orquesta.** Las demás las hace la sesión principal sola.

## Qué ocupa contexto

Lo que está siempre en el contexto se paga en cada turno. Por eso las descripciones de las skills y los subagentes son cortas.

| Pieza | Siempre en el contexto | A pedido |
| --- | --- | --- |
| Estilo `codev` | Su texto entero, en el prompt de sistema | — |
| `implement` · `propose` · `standards` · `bdd` · `create-verification-skill` · `blast-radius` · `correct` · `teach` | Nombre, descripción y `when_to_use`, en el listado de skills | El `SKILL.md` entero, cuando se usan. Queda en la conversación |
| Temas de `standards` | Nada | Solo los que toca el bloque, en el contexto del subagente que los lee |
| `new-project` | Nada: tiene `disable-model-invocation` | El `SKILL.md`, cuando escribís `/codev:new-project` |
| `planner` · `dev` · `tester` · `reviewer` | Nombre y descripción, en el listado de subagentes | Sus instrucciones, en el contexto propio de cada subagente, no en el de la sesión |
| Guardas | Nada: corren fuera del modelo | El mensaje, solo si frenan un comando |

Los subagentes arrancan sin la conversación: cada uno lee el `CLAUDE.md` del proyecto, recibe el encargo y gasta sus propios tokens. Por eso son cuatro y no uno por tarea, y el `tester` corre solo cuando hace falta.

## Piezas

### Estilo `codev`

- **Archivo:** `plugins/codev/output-styles/codev.md` ([diseño §3](diseno.md#3-estilo-codev)).
- **Cuándo:** en toda sesión de un repo con codev activado. `force-for-plugin` lo prende solo y `keep-coding-instructions` mantiene las instrucciones de programación de Claude Code.
- **Qué hace:** define los dos modos, autónomo y guiado, cuándo frenar, qué se muestra en cada uno y el informe al cerrar.
- **Garantía:** ninguna. Es una instrucción. Lo que no puede fallar va en las guardas.

### `implement` · skill

- **Archivo:** `plugins/codev/skills/implement/SKILL.md` ([diseño §5](diseno.md#5-skill-implement)).
- **Cuándo:** «agregá…», «implementá el 12», «veamos el ticket del login», «sigamos con el 12» o `/codev:implement <n>`.
- **Recibe:** un número, una descripción o nada (lo que Christian acaba de pedir).
- **Hace:** ubica o redacta el issue, elige el modo, pide el plan al `planner`, lo guarda en el issue y crea la rama. En autónomo le pasa todo el plan al `dev`; en guiado, de a un bloque, con el OK de Christian. Después corre los tests completos, hace usar la app al `tester` si cambió una pantalla o una API, pide la revisión al `reviewer`, hace corregir lo que encontró y abre el PR.
- **Devuelve:** una rama con un commit por bloque, el PR con `Closes #<n>` y la guía de lectura, y el informe.
- **Modelo y herramientas:** los de la sesión.

### `propose` · skill

- **Archivo:** `plugins/codev/skills/propose/SKILL.md` ([diseño §6](diseno.md#6-skill-propose)).
- **Cuándo:** «tengo una idea…», «¿qué te parece si…?» o `/codev:propose <idea>`.
- **Hace:** hasta 3 preguntas, una mirada al repo y la doc, 2 o 3 enfoques en una tabla y una recomendación. No escribe código.
- **Devuelve:** el issue redactado con la plantilla del repo, que crea con `gh issue create` solo con el OK. Si Christian quiere, sigue `implement`.

### `new-project` · skill

- **Archivo:** `plugins/codev/skills/new-project/` ([diseño §8](diseno.md#8-skill-new-project)).
- **Cuándo:** solo con `/codev:new-project`, en un repo vacío o recién creado.
- **Hace:** pregunta el nombre, la doc y el stack, y copia las plantillas de `plantillas/` completando los marcadores (`{{proyecto}}`, `{{doc}}`…).
- **Devuelve:** el primer commit (repo vacío) o un PR desde `chore/flujo-codev` (repo con commits), y la lista de lo que se configura a mano en GitHub.

### `standards` · skill

- **Archivos:** `plugins/codev/skills/standards/SKILL.md` y un archivo por tema en `temas/` ([diseño §6.1](diseno.md#61-skill-standards)).
- **Cuándo:** cuando un bloque toca diseño, seguridad, datos personales, tests, API y base de datos o accesibilidad. También si pedís una revisión contra las buenas prácticas.
- **Hace:** da listas cortas de reglas con código (`SEG-3`) y fuentes. El `planner` marca los temas de cada bloque, el `dev` lee solo esos y el `reviewer` revisa contra ellos.
- **Devuelve:** nada propio, salvo en una revisión a pedido: una tabla con lo que no se cumple.

### `create-verification-skill` · `blast-radius` · `correct` · `teach` · skills

- **Archivos:** un `SKILL.md` por carpeta en `plugins/codev/skills/` ([diseño §6.2](diseno.md#62-skills-adaptadas-de-pstack)). Están adaptadas de pstack; su licencia está en `plugins/codev/THIRD_PARTY_LICENSES.md`.
- **Cuándo:** hablando. `implement` propone la primera si cambió una pantalla y falta la guía, y el `reviewer` lee `blast-radius` en lo delicado.

| Skill | Qué hace | Qué deja |
| --- | --- | --- |
| `create-verification-skill` | Averigua cómo arrancar y usar la app, y lo prueba | `.claude/skills/verify-<app>/` en el proyecto, en un PR. Después la usa el `tester` |
| `blast-radius` | Comprueba de qué depende que un cambio sea seguro | Un informe en el chat, sin tocar el repo |
| `correct` | Convierte un error repetido en estructura, un tipo, un lint o un test | Un PR, después de un OK |
| `teach` | Explica algo que ya existe | La explicación en el chat, sin tocar el repo |

### `bdd` · skill

- **Archivo:** `plugins/codev/skills/bdd/SKILL.md` ([diseño §6.3](diseno.md#63-skill-bdd)).
- **Cuándo:** si el issue trae Gherkin. La leen el `planner`, para repartir los escenarios entre los bloques, y el `dev`, para pasarlos a tests. También a pedido.
- **Hace:** escribir escenarios claros, verlos fallar antes del código y no cambiar lo aprobado. La herramienta la pone el proyecto.

### `planner` · subagente

- **Archivo:** `plugins/codev/agents/planner.md` ([diseño §7.1](diseno.md#71-planner)).
- **Modelo:** lo elige la sesión en cada llamada ([diseño §7.5](diseno.md#75-modelos)). Esfuerzo alto.
- **Herramientas:** `Read`, `Glob`, `Grep` y `Bash`, que usa solo para leer.
- **Recibe:** el número del issue y, si se retoma o hay que ajustar, lo que ya está hecho o el pedido de cambio.
- **Hace:** lee el `CLAUDE.md`, el issue con sus comentarios y bloqueos, la doc que nombra y el código justo. Frena si hay bloqueos abiertos, la etiqueta `decisión` o una contradicción con la doc.
- **Devuelve:** el plan en bloques (qué, archivos y cómo se prueba), marcando los chicos y los delicados, con opciones, dudas de negocio para preguntarle a Christian, dudas y supuestos técnicos, y lo que queda fuera de alcance.

### `dev` · subagente

- **Archivo:** `plugins/codev/agents/dev.md` ([diseño §7.2](diseno.md#72-dev)).
- **Modelo:** lo elige la sesión: uno más barato si el plan está claro, uno de los más capaces si hay algo delicado. Esfuerzo alto.
- **Herramientas:** `Read`, `Glob`, `Grep`, `Edit`, `Write` y `Bash`. De git, la guarda le deja leer y commitear.
- **Recibe:** el issue, todos los bloques o uno, lo que no hay que tocar y los comandos de test. Para los bloques siguientes o las correcciones, la sesión principal lo retoma con `SendMessage`, así no relee todo.
- **Hace:** solo lo del encargo, con sus tests. Corre tests, lint y typecheck, y en autónomo hace un commit por bloque. Un bug lo ve fallar antes de corregirlo, y una duda técnica la resuelve con un prototipo temporal. Si tiene que tocar algo fuera del encargo o sumar una dependencia, frena y pregunta.
- **Devuelve:** qué hizo y por qué, los archivos, el resultado de las pruebas, las decisiones y las dudas, sin el diff: el diff lo lee la sesión principal del repo.

### `tester` · subagente

- **Archivo:** `plugins/codev/agents/tester.md` ([diseño §7.4](diseno.md#74-tester)).
- **Cuándo:** si cambió una pantalla o una API, antes del `reviewer`.
- **Modelo:** lo elige la sesión. Esfuerzo alto.
- **Herramientas:** `Read`, `Glob`, `Grep`, `Bash`, `Skill` y el MCP de Playwright, si está conectado.
- **Recibe:** el número del issue, qué cambió y cómo levantar la app.
- **Hace:** sigue la guía `verify-*` del proyecto, recorre cada criterio como un usuario y prueba los casos raros alrededor del cambio. No lee el diff ni edita el repo.
- **Devuelve:** cada criterio con «Anda», «Falla» o «Sin probar» y su evidencia, los problemas con sus pasos y un veredicto.

### `reviewer` · subagente

- **Archivo:** `plugins/codev/agents/reviewer.md` ([diseño §7.3](diseno.md#73-reviewer)).
- **Modelo:** lo elige la sesión, si se puede otro que el del `dev`, para no compartir sus puntos ciegos. Esfuerzo alto.
- **Herramientas:** `Read`, `Glob`, `Grep` y `Bash`, que usa para leer y para correr tests o scripts temporales fuera del repo.
- **Recibe:** el número del issue, o lo saca del nombre de la rama.
- **Hace:** compara lo commiteado y lo que no contra el issue, el plan, el `CLAUDE.md` y la Definition of Done. Busca bugs, tests aflojados, alcance de más, secretos, datos personales, errores sin manejar y suposiciones de negocio. Cada bug lo demuestra corriéndolo; si no puede, lo marca «Sin demostrar».
- **Devuelve:** una tabla de hallazgos (Bloqueante, Importante o Menor), los puntos que conviene que lea Christian y un veredicto: «Listo para PR» o «Corregir antes».

### Guardas · hook

- **Archivos:** `plugins/codev/hooks/hooks.json` y `plugins/codev/scripts/guard-git.mjs` ([diseño §4](diseno.md#4-guardas)).
- **Cuándo:** antes de cada llamada a Bash o PowerShell (`PreToolUse`), en la sesión principal y en los subagentes.
- **Hace:** decide si el comando rompe una regla de git (ver abajo). Es Node sin dependencias, así corre igual en cualquier sistema.
- **Devuelve:** nada si pasa. Si frena, sale con código 2 y le explica a Claude, en español, qué hacer en su lugar.

## Guardas

El script recibe por stdin el JSON de la llamada (`tool_input.command`, `cwd` y, en un subagente, `agent_type`), parte el comando en los comandos encadenados y mira cada uno, también los que van envueltos (`bash -c`, `timeout`, `$(…)`). El cuerpo de un heredoc es texto y no se mira, salvo que lo reciba un shell. Si no entiende un comando, lo deja pasar; si falla la propia guarda, lo frena.

```mermaid
flowchart TD
    IN["Comando de Bash o PowerShell"] --> V{"¿Trae un comando<br/>y menciona git o gh?"}
    V -->|"no"| OK(["Pasa"])
    V -->|"sí"| P["Lo parte en comandos encadenados"]
    P --> NX{"¿Qué es esta parte?"}
    NX -->|"cd"| DIR["Anota la carpeta<br/>donde corre lo que sigue"] --> SIG
    NX -->|"git switch o checkout"| SW["Anota la rama<br/>para lo que sigue"] --> SIG
    NX -->|"git push"| F{"¿Es force?"}
    F -->|"sí"| B1(["Frena: no se reescribe<br/>historia publicada"])
    F -->|"no"| DST{"¿El destino es main o master,<br/>o todas las ramas?"}
    DST -->|"sí"| B2(["Frena: rama y PR"])
    DST -->|"no"| NV{"¿Saltea los hooks?"}
    NV -->|"sí"| B5(["Frena: no se saltean<br/>los hooks"])
    NV -->|"no"| SIG
    NX -->|"git commit"| CM{"¿Está en main o master<br/>y el repo ya tiene commits?"}
    CM -->|"sí"| B3(["Frena: creá la rama primero"])
    CM -->|"no"| NV
    NX -->|"merge de un PR con gh"| B4(["Frena: el merge<br/>lo hace Christian"])
    NX -->|"otra cosa"| SIG{"¿Quedan partes?"}
    SIG -->|"sí"| NX
    SIG -->|"no"| OK
```

- **Force** es `--force`, `-f` (también junto a otros flags, como `-uf`), `--force-with-lease`, `--force-if-includes` o un refspec que empieza con `+`.
- **El destino** sale del refspec (`HEAD:main`, `refs/heads/main`) o, si no hay, de la rama actual.
- **La rama actual y si hay commits** se leen del repo donde corre cada parte: el de la carpeta que dejó el último `cd`, o el de `git -C <ruta>`.
- **Merge con gh** es `gh pr merge`, `gh api …/pulls/<n>/merge` o las mutaciones `mergePullRequest` y `enablePullRequestAutoMerge` de GraphQL, también con `gh` llamado por ruta.
- **Saltear los hooks** es `--no-verify`, `git commit -n` o `git -c core.hooksPath=…`.
- **`main` por la API** es `gh api …/git/refs/heads/main` con un método que no sea GET.
- **Los subagentes de codev** tienen además una lista de lo permitido: con git y `gh` leen, y el `dev` también usa `add`, `mv`, `rm` y `commit`. Lo demás se frena.
- **No cubre** un destino en una variable, scripts, alias ni mover `main` solo en local. La lista está en el [diseño, §4](diseno.md#4-guardas).

Cada caso tiene su test en `tests/guard-git.test.mjs`, y la tabla completa está en el [diseño, §4](diseno.md#4-guardas).

## Dónde queda el estado

codev no guarda estado propio en archivos aparte: todo queda en git y en GitHub, así se puede seguir desde otra compu o en otra sesión.

| Qué | Dónde |
| --- | --- |
| El plan y el modo | Un comentario del issue que empieza con `<!-- codev:plan -->`, escrito con tu cuenta de `gh` |
| Los bloques hechos | Los commits de la rama, uno por bloque |
| El bloque en curso | Los cambios sin commitear |
| La revisión y el informe | El PR |

## Dónde se activa

```mermaid
flowchart LR
    GHR[("GitHub<br/>BFChristian/codev")]
    subgraph PC["Tu compu, una vez"]
        CAT["Catálogo bfchristian<br/>~/.claude/plugins/marketplaces"]
        CACHE["codev, la versión instalada<br/>~/.claude/plugins/cache"]
    end
    subgraph REPOS["Cada repo"]
        R1["Proyecto de desarrollo<br/>codev activado"]
        R2["Repo de QA<br/>sin codev"]
        R3["codev, el kit<br/>sin codev"]
    end
    GHR -->|"marketplace update"| CAT
    CAT -->|"plugin update"| CACHE
    CACHE -->|"se carga"| R1
```

- **El plugin vive una vez por compu,** en la caché, y lo comparten todos los repos donde está activado.
- **Cada repo decide si lo usa,** con `enabledPlugins` en su `.claude/settings.json`, que se commitea. Ese archivo no guarda la versión.
- **Por qué por repo:** el estilo se prende en toda sesión donde el plugin está activo, e `implement` se dispara hablando. A nivel usuario se metería en repos que trabajan distinto, como los de QA.
- **Lo que se pierde:** las guardas tampoco corren en los repos sin codev.

Cómo instalarlo y actualizarlo está en el [README](../README.md#instalar). La decisión completa, con lo que se descartó, en el [diseño, §9](diseno.md#9-flujo-base-y-proyecto).

## Tests y CI

| Archivo | Qué verifica |
| --- | --- |
| `tests/guard-git.test.mjs` | Cada fila de la tabla de las guardas, más los casos borde: flags juntos, `cd` y `git -C`, cambio de rama en la cadena, comillas, heredocs, comandos envueltos, `gh` por ruta, permisos de cada subagente y qué pasa si falla la guarda |
| `tests/new-project.test.mjs` | Que estén todas las plantillas, que no quede nada de Inqüleados, que cada marcador esté en la tabla del `SKILL.md` y que el hook `pre-push` sea ejecutable |
| `tests/agents-and-skills.test.mjs` | Nombres de las piezas, que toda mención `codev:<pieza>` exista, que ninguno fije su modelo, esfuerzo, herramientas de cada subagente, y la licencia y las conexiones de las skills adaptadas de pstack |
| `tests/standards.test.mjs` | Que cada tema esté en la tabla de la skill, con fecha, fuentes y hasta 15 reglas, y que toda regla citada exista |
| `tests/docs.test.mjs` | Que cada link relativo del README, el `CLAUDE.md` y `docs/` apunte a un archivo y un ancla que existen, y que no queden marcadores como `<n>` fuera de código, que GitHub no muestra |

El CI corre `node --test` y `claude plugin validate .` en cada PR, con una versión fija de Claude Code que se sube a mano en `.github/workflows/ci.yml`.

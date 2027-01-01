# codev · guía de uso

Cómo se trabaja con codev en un proyecto, paso a paso. Para instalarlo, mirá el [README](../README.md#instalar). Para ver cómo está armado por dentro, la [arquitectura](arquitectura.md). El porqué de cada decisión está en el [diseño](diseno.md).

## Antes de arrancar

- **codev activado en el repo.** En una sesión nueva, `/output-style` tiene que mostrar `codev:codev`. Si no, mirá «[Instalar](../README.md#instalar)».
- **`gh` con sesión iniciada** (`gh auth status`): codev lee y comenta issues, crea ramas y abre PR con `gh`.
- **Un `CLAUDE.md` en el proyecto,** con los comandos de lint, typecheck y tests, y las áreas de commit. `/codev:new-project` lo deja armado.
- **Opus en la sesión principal,** que es la que orquesta y decide cuándo frenar. El modelo de cada subagente lo elige ella.

## Qué decir según lo que quieras

A codev se le habla normal. Estas son las entradas:

```mermaid
flowchart TD
    Q{"¿Qué querés hacer?"}
    Q -->|"pensar algo nuevo"| P["«Tengo una idea…»<br/>propose"]
    Q -->|"hacer algo, con o sin issue"| I["«Agregá…» · «implementá el 12»<br/>implement"]
    Q -->|"quedó a medias"| R["«Sigamos con el 12»<br/>implement, retomando"]
    Q -->|"arrancar un repo"| N["/codev:new-project"]
    Q -->|"revisar una rama"| V["«Revisá la rama<br/>con codev:reviewer»"]
    N -->|"repo listo"| P
    P -->|"issue con tu OK"| I
    I --> PR(["PR listo para que lo revises y mergees"])
    R --> PR
```

| Querés | Decís | Pasa |
| --- | --- | --- |
| Pensar una idea | «Tengo una idea…» · «¿qué te parece si…?» | 2 o 3 enfoques, una recomendación y el issue redactado |
| Hacer una feature | «Agregá el login con Google» | El issue para tu OK, y de corrido hasta el PR |
| Implementar un issue | «Implementá el 12» · «veamos el ticket del login» | Si está completo, de corrido hasta el PR |
| Ir paso a paso | «Implementá el 12 de a bloques» | El diff de cada bloque, con tu OK |
| Retomar | «Sigamos con el 12» | Te cuenta en qué quedó y sigue con lo que falta, en el modo del plan |
| Revisar una rama | «Revisá la rama con codev:reviewer» | Una tabla de hallazgos y un veredicto, sin tocar archivos |
| Revisar contra las buenas prácticas | «Revisá esto contra las buenas prácticas» · `/codev:standards seguridad` | Una tabla con lo que no se cumple, con la regla y la sugerencia |
| Que codev pueda usar tu app | «Armá la guía para probar la app» | Una guía en el repo, probada una vez. Desde ahí, codev usa la app cuando cambia una pantalla o una API |
| Pasar escenarios a tests | «Pasá los escenarios del 12 a tests» | Los mismos escenarios del issue, corriendo. En una feature lo hace solo |
| Saber qué puede romper un cambio | «¿Qué puede romper el PR 18?» | De qué depende que sea seguro, con la prueba, y los riesgos |
| Que un error no vuelva | «Siempre pasa lo mismo con las fechas» | Los casos, el arreglo que propone y, con tu OK, un PR |
| Entender algo que ya existe | «Explicame cómo anda el login» | La explicación por partes, sin tocar nada |
| Arrancar un repo | `/codev:new-project` | Plantillas, `CLAUDE.md`, hook y la lista de lo que se configura a mano |

«Ticket», «issue» o «historia» quieren decir un issue de GitHub del repo. Si lo nombrás por descripción, codev lo busca entre los abiertos: si hay uno claro lo nombra y sigue, si hay varios te pregunta cuál, y si no hay ninguno lo redacta y te lo muestra.

## Los dos modos

| | Autónomo | Guiado |
| --- | --- | --- |
| Cuándo | Una feature nueva o un cambio que toca varias partes | Configuración, un ajuste o pocas líneas |
| Tu OK | Uno, al issue | Al plan y a cada bloque |
| Qué ves | Una línea por etapa y el PR | El diff de cada bloque, con su explicación |
| Cómo lo pedís | «De corrido» | «De a bloques» · «explicame mientras lo hacés» |

Claude elige según el tamaño, te dice cuál eligió y lo cambiás cuando quieras.

## Una feature de corrido

```mermaid
sequenceDiagram
    actor C as Christian
    participant S as Sesión principal
    participant PL as planner
    participant D as dev
    participant T as tester
    participant R as reviewer
    participant GH as GitHub

    C->>S: «Agregá el login con Google»
    S->>C: preguntas, todas juntas, y el issue redactado
    C->>S: OK
    S->>GH: crea el issue
    S->>PL: número del issue
    PL-->>S: plan en bloques y dudas
    opt Hay dudas de negocio
        S->>C: preguntas con opciones
        C->>S: respuestas
    end
    S->>GH: comenta el plan y crea la rama
    S->>D: todos los bloques
    D-->>S: un commit por bloque y las pruebas
    S->>S: lint, typecheck y tests completos
    opt Cambió una pantalla o una API
        S->>T: número del issue
        T-->>S: qué anda, qué falla y capturas
    end
    S->>R: número del issue
    R-->>S: hallazgos y veredicto
    opt Hay algo que corregir, hasta 2 vueltas
        S->>D: hallazgos
        D-->>S: correcciones
        S->>R: solo las correcciones
    end
    S->>GH: abre el PR con la guía de lectura
    S->>C: resumen y link
    C->>GH: revisa y mergea con squash
```

1. **El issue.** Objetivo, criterios, qué queda afuera y riesgos. Es lo único que aprobás, salvo que aparezca una duda de negocio, así que leelo con ganas: un malentendido acá sale barato. Si el issue ya existe y está completo, «implementá el 12» es el OK y arranca directo.
2. **El plan.** Lo arma el `planner` y queda comentado en el issue, por si querés mirarlo o retomarlo.
3. **El código.** Un solo `dev` hace la feature entera, con sus tests. Los escenarios del issue pasan a tests que primero fallan y después pasan.
4. **La prueba en la app.** Si cambió una pantalla o una API, el `tester` la usa como una persona y guarda capturas.
5. **La revisión.** El `reviewer` busca bugs, criterios sin cumplir y tests aflojados, y cada bug lo demuestra corriéndolo. Lo importante se corrige y se vuelve a mirar.
6. **El PR,** con la guía de lectura. El merge es tuyo.

### Las dudas de negocio

codev no supone nada que cambie qué hace la app: quién puede, límites, plata, textos, avisos o qué pasa si algo falla. Te lo pregunta en una ventana con opciones, con la recomendada primero, y siempre podés escribir otra respuesta. Por ejemplo:

> **¿Cuántas fotos puede subir un dueño por propiedad?**
>
> 1. Hasta 10 (recomendada): alcanza para la mayoría y carga rápido
> 2. Hasta 20: más detalle, y la página tarda más
> 3. Sin límite

- Las junta al armar el issue y el plan, así no te corta en medio del código. Si igual aparece una, frena y pregunta.
- Lo que contestás queda en el issue y en «Decisiones» del PR.
- Si te da lo mismo, contestá «elegí vos»: usa la recomendada y lo anota.
- Lo técnico, como qué librería o qué índice, lo decide solo y te lo cuenta en el PR.
- En Copilot la ventana existe, pero las preguntas van de a una. Si la herramienta no tiene ventana, te las hace numeradas en el chat.

### Cuándo frena igual

Si hay una duda de negocio; si hay que borrar o migrar datos, cambiar un contrato o sumar un servicio pago y el issue no lo dice; si el mismo problema sigue después de 3 intentos; o si conviene partir el trabajo en varios PR. También si el issue tiene bloqueos abiertos, la etiqueta `decisión` o contradice la doc.

Para que no te pida permiso por cada comando, usá Claude Code en modo automático. Las versiones nuevas ya arrancan así en la terminal y en VS Code. Ese modo permite el push a `main`: lo frenan las guardas y el ruleset «Protect main», así que fijate que el ruleset esté activo.

## Qué leer en el PR

Con esto alcanza para decidir, sin leer todo el código:

| Sección | Qué tiene |
| --- | --- |
| En corto | Qué cambia para quien usa la app |
| Criterios | Cada criterio, el test que lo cubre, su resultado y si anduvo en la app |
| Decisiones | Lo de negocio que contestaste, y lo técnico que eligió codev, con el porqué |
| Mirá esto | Hasta 5 links a las líneas delicadas |
| Revisión | Qué encontraron el `tester` y el `reviewer`, con qué lo demostraron, qué se corrigió y qué queda |
| Cómo se probó | Los comandos y lo que no se probó |

**Leé siempre lo de «Mirá esto».** Ahí van los cambios de login y permisos, pagos, datos personales, migraciones y contratos. Si el PR es un borrador, quedó algo bloqueante sin resolver y lo dice primero. Todavía nadie usa la app antes del PR: si cambió una pantalla, probala vos.

## De a bloques

En modo guiado ves cada cambio antes del commit. Si es un solo bloque chico, Claude arma el plan sin llamar al `planner`.

```mermaid
flowchart TD
    E["Encargo al dev"] --> H["El dev implementa<br/>y corre los tests"]
    H --> V{"Claude revisa<br/>git status y git diff"}
    V -->|"algo no cierra<br/>o fallan tests"| H
    V -->|"está bien"| M["Te muestra qué hizo,<br/>por qué y el diff"]
    M --> OK{"¿Tu OK?"}
    OK -->|"pedís ajustes"| H
    OK -->|"OK"| CM["Commit del bloque<br/>y push de la rama"]
    CM --> N(["Bloque siguiente"])
```

- **El informe del dev no es prueba.** Claude mira el diff real antes de mostrarte nada.
- **El diff de cada archivo:** completo si son cambios chicos, aunque sean 3 archivos con 2 líneas cada uno. Si es un archivo nuevo o largo, qué tiene y la parte que importa.
- **Un commit por bloque,** con `git add` de sus archivos (nunca `-A`) y el mensaje `<tipo>(<área>): <qué> (#<n>)`. El push va en cada bloque, así se puede retomar desde otra compu.
- **Bloque chico** (pocas líneas en archivos que ya existen): lo hace Claude directamente, sin el dev.
- **Bloque delicado** (datos existentes, concurrencia, seguridad o un contrato de API o de datos): Claude elige para el dev uno de los modelos más capaces, y te lo dice.
- **De corrido:** si a mitad de camino le decís «seguí de corrido», hace los bloques que faltan en modo autónomo.

## Buenas prácticas

codev trae listas cortas por tema: diseño (con SOLID), seguridad, datos personales, tests, API y base de datos, y accesibilidad. No tenés que pedirlas:

- El plan dice qué temas toca cada bloque, el `dev` sigue esas reglas y el `reviewer` revisa contra ellas.
- Cada regla tiene un código, como `SEG-3` o `DAT-8`, para que puedas buscarla en [`temas/`](../plugins/codev/skills/standards/temas).
- Si el `CLAUDE.md` del proyecto dice otra cosa, gana el proyecto.

En un proyecto que ya existe, sumá dos cosas una sola vez. `/codev:new-project` ya las deja en los nuevos:

1. En el `CLAUDE.md`, sección «Contexto», los países de tus usuarios: `- Países: Argentina y Unión Europea.` De ahí salen las reglas de datos personales, que no reemplazan a un abogado.
2. En `.claude/settings.json`, dentro de `permissions`, `"allow": ["Read(~/.claude/plugins/cache/bfchristian/**)"]`, para que Claude no te pida permiso cada vez que lee un tema.

## Probar, medir riesgos y entender

Cuatro skills sueltas, adaptadas de [pstack](https://github.com/cursor/plugins/tree/main/pstack). Se piden hablando:

- **La guía para usar la app** (`create-verification-skill`) conviene armarla una vez por proyecto, apenas la app arranca en local. La sigue el `tester`. Sin ella intenta levantar la app con lo que diga el `CLAUDE.md`, y si no puede te lo avisa en el PR. Si la app cambió mucho, pedile «actualizá la guía».
- **Qué puede romper un cambio** (`blast-radius`) sirve cuando un PR chico te da desconfianza. En login, pagos, datos personales, migraciones y contratos, el `reviewer` ya lo hace solo.
- **Errores que se repiten** (`correct`): en vez de sumar otra regla escrita, busca que el error falle solo, con un tipo, un lint o un test.
- **Entender algo** (`teach`): «explicame el PR 18» explica lo que ya está hecho. Si querés que te explique mientras trabaja, decí «de a bloques».

## Cómo se ve en el chat

Un ejemplo inventado, en un proyecto con Nest. De corrido, después de tu OK al issue:

> Modo autónomo: toca la API, la base y la web.
>
> ▸ Plan · 4 bloques, comentado en el issue
> ▸ Código · 4 commits · `pnpm test` · 31 ✔
> ▸ App · 3 criterios · anda
> ▸ Revisión · 1 importante corregido
>
> **#12 · Listar las propiedades de cada dueño · PR #18**
>
> **Qué cambia:** cada dueño ve sus propiedades en un listado paginado.
>
> **Mirá esto:** el filtro por dueño en `properties.service.ts:24` y la migración del índice.
>
> **Pruebas:** `pnpm test` · 32 ✔ · lint ✔ · typecheck ✔. El tester recorrió los 3 criterios en la app.
>
> **Pendiente:** buscar por dirección, como issue nuevo.

De a bloques, primero el plan:

> **#12 · Listar las propiedades de cada dueño**
>
> **Entendí:** cada dueño ve solo sus propiedades, en un listado paginado.
>
> **Plan** (rama `feat/12-listar-propiedades`):
>
> 1. **Página vacía en la web** · `PropertiesList.tsx` · chico
> 2. **Servicio y controller** · `properties.service.ts`, `properties.controller.ts` y sus tests
> 3. **Índice por dueño** · una migración nueva · delicado: toca una tabla con datos
> 4. **Listado en la web** · `PropertiesList.tsx` y los escenarios del issue en `12-listar-propiedades.feature`
>
> **Opciones:** paginar con offset (simple, el que recomiendo) o con cursor (aguanta mejor muchas filas, pero es más trabajo).
>
> **Dudas:** ¿el tamaño de página es fijo o lo elige el usuario?

Después, cada bloque:

> **Bloque 2/4 · Servicio y controller**
>
> Sumé `findAll` al servicio y el endpoint `GET /properties`. Filtra por el dueño de la sesión, porque el issue pide que nadie vea propiedades ajenas.
>
> `src/properties/properties.service.ts`
>
> ```diff
> +  async findAll(ownerId: string, page = 1) {
> +    return this.repo.find({
> +      where: { ownerId },
> +      skip: (page - 1) * PAGE_SIZE,
> +      take: PAGE_SIZE,
> +    });
> +  }
> ```
>
> `src/properties/properties.controller.ts`
>
> ```diff
> +  @Get()
> +  findAll(@CurrentUser() user: AuthUser, @Query('page') page?: number) {
> +    return this.properties.findAll(user.id, page);
> +  }
> ```
>
> `src/properties/properties.service.spec.ts` (nuevo): 3 tests, para el filtro por dueño, el paginado y la página vacía. `pnpm test` · 3 ✔
>
> El bloque 3 es el delicado: lo hace el dev con Opus. ¿Sigo?

## Retomar

Con «sigamos con el 12», o si codev encuentra la rama o el plan del issue al arrancar:

```mermaid
flowchart LR
    PC["Plan comentado<br/>en el issue"] --> CMP{"Compara"}
    LOG["Commits de la rama"] --> CMP
    WT["Cambios sin commitear"] --> CMP
    CMP --> EST["Te cuenta qué está hecho<br/>y cuál sigue"]
    EST -->|"de corrido, o con tu OK<br/>si es guiado"| B(["Sigue con lo que falta"])
```

- Los bloques hechos salen de los commits de la rama, no de casillas en el comentario: hay una sola fuente y nada que mantener sincronizado.
- Funciona desde otra compu, porque el plan está en el issue y la rama se pushea: en guiado, en cada bloque; en autónomo, cuando termina el `dev`.
- Si hay rama pero no plan, el `planner` planifica lo que falta. Si la rama ya tiene un PR abierto, Claude te pregunta qué hacer.

## De una idea a un issue

Con «tengo una idea…» o «¿qué te parece si…?», codev piensa la idea con vos y no escribe código:

1. Si falta algo clave, te hace hasta 3 preguntas.
2. Mira el `CLAUDE.md`, la doc que toca la idea y el código que cambiaría, sin leer todo.
3. Te muestra 2 o 3 enfoques en una tabla: cómo, a favor, en contra, esfuerzo (1 · 2 · 3 · 5 · 8) y riesgo.
4. Recomienda uno, con el porqué, y te dice qué falta decidir.
5. Si elegís uno, redacta el issue con la plantilla del repo y te pregunta si lo crea y lo implementa, o solo lo crea.

## Un repo nuevo

`/codev:new-project` se escribe a propósito: Claude no la usa por su cuenta. En un repo vacío o recién creado:

1. Te pregunta todo junto: nombre, descripción e idioma; dónde vive la doc (Drive, Notion o el repo); los países de tus usuarios; el stack y la carpeta de los `.feature`.
2. Te muestra qué archivos va a crear y espera tu OK.
3. Crea las plantillas de issues y PR, el hook `pre-push`, `docs/flujo-de-trabajo.md`, el ADR 0000, el `CLAUDE.md` base y `.claude/settings.json` con codev activado.
4. En un repo vacío hace el primer commit en `main` y el push lo hacés vos. Si el repo ya tiene commits, trabaja en la rama `chore/flujo-codev` y abre un PR.
5. Termina con la lista de lo que hay que configurar a mano en GitHub: tipos de issue, etiquetas, Project, merge con squash, la protección de `main` y el hook en cada clon.

## Qué no hace nunca

| Qué | Cómo se asegura |
| --- | --- |
| Push a `main` o `master` | Guardas: frenan el comando |
| Force push | Guardas |
| Commit en `main`, salvo el primero de un repo vacío | Guardas |
| Mergear un PR | Guardas |
| Saltear los hooks de git (`--no-verify`) | Guardas |
| Que un subagente cambie la rama, haga push o escriba en GitHub | Guardas |
| Aflojar un test para que pase | Instrucción del `dev`, y lo busca el `reviewer` |
| `git add -A` | Instrucción de `implement` |
| Seguir con una suposición de negocio | Instrucción de toda la suite, y lo busca el `reviewer` |
| Sumar dependencias sin preguntar | Instrucción del `dev` |
| Armar documentos aparte para explicar | Instrucción del estilo |

Las guardas son un hook: corren siempre, aunque Claude se equivoque, pero solo en los repos con codev activado. Lo demás son instrucciones, que Claude sigue pero no están garantizadas. El detalle de cómo deciden las guardas está en la [arquitectura](arquitectura.md#guardas).

## Preguntas frecuentes

**¿Por qué no hay un `/codev` para arrancar?**
Porque no hace falta: en un repo activado, el estilo está prendido desde que abrís la sesión, e `implement` y `propose` se usan solas cuando hablás. Un `/codev` habría que escribirlo cada vez, y una skill no puede prender un estilo. Está en el [diseño, §9](diseno.md#9-flujo-base-y-proyecto).

**¿Cómo sé que está activo?**
`/output-style` muestra `codev:codev`, y `claude plugin list`, corrido desde la carpeta del repo, muestra codev activado con scope `project`.

**¿Qué pasa si el `CLAUDE.md` del proyecto dice otra cosa?**
Gana el proyecto. codev trae el flujo base y cada proyecto pone lo suyo.

**¿Puedo cambiar el plan a mitad de camino?**
Sí. Escribile en cualquier momento, también en medio de un trabajo de corrido: Claude ajusta el plan y te dice qué cambió. Si el cambio es grande, te propone partir el issue.

**¿Por qué no reparte el trabajo entre varios dev a la vez?**
Porque cada uno arranca sin contexto, gasta sus propios tokens y se pisa con los demás en los mismos archivos. Un solo `dev` conserva la feature entera. Lo que sí se separa es la planificación y la revisión, donde otra mirada suma. El criterio está en el [diseño, §5](diseno.md#5-skill-implement).

**¿Cómo sé cuánto gasta?**
En los planes pagos, `/usage` separa el gasto por skill, subagente y plugin.

**¿Qué modelo usa cada uno?**
La sesión principal, el que elijas (se recomienda Opus). Ella elige el de cada subagente según la dificultad: uno más barato si el plan está claro, y uno de los más capaces para lo enredado, lo delicado y la revisión. Te dice cuál usó en cada etapa. Si querés uno en particular, pedíselo («el plan hacelo con Fable») o dejalo escrito en el `CLAUDE.md` del proyecto. En Copilot se usa lo que elijas en su selector. El porqué está en el [diseño, §7.5](diseno.md#75-modelos).

**¿Las guardas me frenan a mí en la terminal?**
No. Son un hook de Claude Code: frenan solo los comandos que corre Claude. A vos te frenan el push a `main` el hook `pre-push` de git que deja `new-project` y el ruleset «Protect main» de GitHub.

**¿Por qué se frenan todos los comandos con un error de la guarda?**
La guarda no pudo correr, y en ese caso frena. Casi siempre es porque falta Node en el `PATH`: probá `node --version`.

**¿Cómo actualizo codev?**
Una vez por compu, no por repo. Está en el [README](../README.md#actualizar).

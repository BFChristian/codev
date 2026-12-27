# codev

Suite de Claude Code para programar con un co-desarrollador, como en pair programming: plan por bloques, opciones, el diff de cada bloque antes de seguir e informe al cerrar. Es un plugin con un estilo de salida, skills, tres subagentes y guardas que protegen `main`.

**Estado:** v0.4.0, estable.

## Cómo funciona

Le hablás a Claude como siempre, en un repo donde codev está activado. La sesión principal, con el estilo `codev`, es la única que habla con vos: entiende el pedido, usa la skill que corresponde y reparte el trabajo entre los subagentes. Cada comando de git o `gh` pasa antes por las guardas.

```mermaid
flowchart LR
    C(["Christian"])
    subgraph S["Sesión principal · estilo codev"]
        direction TB
        I["implement"]
        P["propose"]
        N["new-project"]
    end
    subgraph A["Subagentes"]
        direction TB
        PL["planner · Opus<br/>arma el plan"]
        D["dev · Sonnet<br/>implementa un bloque"]
        R["reviewer · Opus<br/>revisa antes del PR"]
    end
    H{{"Guardas"}}
    G[("GitHub<br/>issues · ramas · PR")]

    C <-->|"pedidos, plan,<br/>diffs y OK"| S
    I --> PL
    I --> D
    I --> R
    S -->|"git · gh"| H
    H -->|"si no rompe una regla"| G
```

- **Pair programming:** antes de editar, Claude muestra el plan en bloques y espera tu OK. Después de cada bloque te muestra el diff y vuelve a esperar.
- **Todo en el chat:** el plan, las dudas y los diffs van en la conversación, no en documentos aparte.
- **Guardas:** frenan el push a `main`, el force push, los commits en `main` y el merge de PR, aunque Claude se equivoque. El merge lo hacés vos.

## Qué trae

| Pieza | Tipo | Cómo se usa | Qué hace |
| --- | --- | --- | --- |
| `codev` | Estilo | Se activa solo | Plan por bloques, opciones, el diff de cada bloque, informe y próximos pasos |
| `implement` | Skill | «Implementá el 12», «sigamos con el 12» | Lleva un issue por bloques hasta el PR, y retoma uno empezado |
| `propose` | Skill | «Tengo una idea…» | Piensa una idea con 2 o 3 enfoques y redacta el issue |
| `new-project` | Skill | `/codev:new-project` | Prepara un repo nuevo con el mismo flujo: plantillas, `CLAUDE.md` y protecciones de `main` |
| `standards` | Skill | La usan los subagentes, o «revisá esto contra las buenas prácticas» | Reglas cortas por tema: diseño y SOLID, seguridad, datos personales, tests, API y base, accesibilidad |
| `planner` | Subagente (Opus) | Lo llama `implement` | Investiga el issue y arma el plan en bloques |
| `dev` | Subagente (Sonnet) | Lo llama `implement` | Implementa un bloque con sus tests |
| `reviewer` | Subagente (Opus) | Lo llama `implement` antes del PR | Revisión independiente del diff |
| Guardas | Hook | Siempre | Frenan el push a `main`, el force push, los commits en `main` y el merge de PR |

## Usar

A codev se le habla normal; no hace falta ningún comando.

| Decís | Qué pasa |
| --- | --- |
| «Implementá el 12» · «veamos el ticket del login» | El `planner` arma el plan y Claude te lo explica. Con tu OK, el `dev` hace cada bloque y Claude te muestra el diff antes del commit. Al final revisa el `reviewer` y Claude abre el PR |
| «Sigamos con el 12» | Retoma el issue: el plan quedó comentado en el issue y los bloques hechos salen de los commits de la rama |
| «Tengo una idea…» · «¿qué te parece si…?» | Piensa la idea con vos, con 2 o 3 enfoques y una recomendación, y redacta el issue, que crea solo con tu OK |
| `/codev:new-project` | Prepara un repo nuevo con el flujo y termina con la lista de lo que hay que configurar a mano en GitHub |
| «Revisá la rama con codev:reviewer» | Una tabla de hallazgos y un veredicto, sin tocar archivos |

También están como comandos: `/codev:implement <n>` y `/codev:propose <idea>`.

El paso a paso, con diagramas y un ejemplo de cómo se ve un bloque en el chat, está en la [guía de uso](docs/uso.md).

## Instalar

codev se activa por repo, solo en los proyectos de desarrollo. Así su estilo y sus skills no se meten en las sesiones de otros repos.

| Repo | ¿codev? | Por qué |
| --- | --- | --- |
| Proyectos de desarrollo, como Inqüleados | Sí | Es para lo que está hecho |
| Repos de QA | No | Trabajan con su propio flujo y sus propias herramientas |
| Este repo, el kit | No | Acá se construye el plugin. Se prueba en un repo de prueba (ver [Desarrollar en local](#desarrollar-en-local)) |

Necesitás [Node](https://nodejs.org) en el `PATH`: lo usan las guardas, y sin Node frenan todos los comandos.

Una vez por compu, sumá el catálogo:

```bash
claude plugin marketplace add BFChristian/codev
```

En cada repo donde lo quieras, desde su carpeta:

```bash
claude plugin install codev@bfchristian --scope project
```

`--scope project` lo deja en el `.claude/settings.json` del repo, que se commitea: en otra compu, Claude Code ofrece instalarlo al abrir el repo. Si ya lo tenés instalado, usá `claude plugin enable codev@bfchristian --scope project`. Los repos que arma `/codev:new-project` ya lo traen activado.

Si antes lo instalaste para todos tus proyectos, primero activalo en tus repos y después desactivalo a nivel usuario:

```bash
claude plugin disable codev@bfchristian --scope user
```

Al abrir una sesión nueva en un repo activado, `/output-style` muestra `codev:codev`. Las guardas también corren solo en esos repos.

## Actualizar

El plugin se guarda una vez por compu, en `~/.claude/plugins/cache/bfchristian/codev/<versión>`, y todos los repos usan esa copia. El `.claude/settings.json` de cada repo guarda solo que codev está activado y de qué catálogo sale, nunca la versión: actualizar no cambia nada en los repos ni pide commit.

En cada compu, cuando sale una versión nueva:

```bash
claude plugin marketplace update bfchristian   # trae el catálogo nuevo
claude plugin update codev@bfchristian         # pasa el plugin a la última versión
```

La versión nueva se carga en la próxima sesión. Para no hacerlo a mano, activá la actualización automática del catálogo en `/plugin` → Marketplaces: los catálogos de terceros vienen sin ella.

Para ver qué versión corre en un repo, corré `claude plugin list` desde su carpeta. Si muestra una versión vieja con scope `project`, corré ahí `claude plugin update codev@bfchristian --scope project`.

## Documentación

- [Guía de uso](docs/uso.md): cómo se trabaja con codev, paso a paso, con diagramas, un ejemplo y preguntas frecuentes.
- [Arquitectura](docs/arquitectura.md): las piezas, quién llama a quién, qué está siempre en el contexto y cómo deciden las guardas.
- [Diseño](docs/diseno.md): la fuente de verdad, con el texto de cada pieza y el porqué de cada decisión.

## Desarrollar en local

Agregá el catálogo desde tu clon y, desde un repo de prueba, instalá el plugin:

```bash
claude plugin marketplace add <ruta-a-tu-clon-de-codev>
claude plugin install codev@bfchristian --scope project
```

Con el catálogo en una ruta local, Claude Code lee los archivos del clon: los cambios se cargan con `/reload-plugins` o en la próxima sesión, sin subir la versión.

Para volver a la versión publicada:

```bash
claude plugin marketplace remove bfchristian
claude plugin marketplace add BFChristian/codev
claude plugin install codev@bfchristian --scope project
```

Para publicar un cambio, subí `version` en `plugins/codev/.claude-plugin/plugin.json`: sin eso, `claude plugin update` no lo trae.

Las guardas se prueban en un repo de prueba, no en un proyecto que ya tenga el `deny` de respaldo en `.claude/settings.json`, porque ese `deny` frena antes que el hook.

## Probar

```bash
node --test                   # tests de las guardas, de new-project, de los subagentes y skills y de la doc
claude plugin validate .      # valida el catálogo y el plugin
```

Los dos corren en CI en cada PR. El CI instala una versión fija de Claude Code, para que una versión nueva no rompa el check sin que cambie nada en el repo. Para subirla, cambiá el número en `.github/workflows/ci.yml` (`npm install -g @anthropic-ai/claude-code@<versión>`) y fijate que el check `claude plugin validate` siga en verde.

## Licencia

MIT. Ver [LICENSE](LICENSE).

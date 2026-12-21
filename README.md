# codev

Suite de Claude Code para programar con un co-desarrollador, como en pair programming: plan por bloques, opciones, el diff de cada bloque antes de seguir e informe al cerrar. Es un plugin con un estilo de salida, skills, tres subagentes y guardas que protegen `main`.

**Estado:** v0.4.0, estable. El diseño está en [docs/diseno.md](docs/diseno.md).

## Qué trae

| Pieza | Tipo | Cómo se usa | Qué hace |
| --- | --- | --- | --- |
| `codev` | Estilo | Se activa solo | Plan por bloques, opciones, el diff de cada bloque, informe y próximos pasos |
| `implement` | Skill | «Implementá el 12», «sigamos con el 12» | Lleva un issue por bloques hasta el PR, y retoma uno empezado |
| `propose` | Skill | «Tengo una idea…» | Piensa una idea con 2 o 3 enfoques y redacta el issue |
| `new-project` | Skill | `/codev:new-project` | Prepara un repo nuevo con el mismo flujo: plantillas, `CLAUDE.md` y protecciones de `main` |
| `planner` | Subagente (Opus) | Lo llama `implement` | Investiga el issue y arma el plan en bloques |
| `dev` | Subagente (Sonnet) | Lo llama `implement` | Implementa un bloque con sus tests |
| `reviewer` | Subagente (Opus) | Lo llama `implement` antes del PR | Revisión independiente del diff |
| Guardas | Hook | Siempre | Frenan el push a `main`, el force push, los commits en `main` y el merge de PR |

## Instalar

codev se activa por repo, solo en los proyectos de desarrollo. Así su estilo y sus skills no se meten en las sesiones de otros repos.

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

## Usar

A codev se le habla normal; no hace falta ningún comando.

- **«Implementá el 12»** o **«veamos el ticket del login»** lleva el issue hasta el PR:
  1. El `planner` lee el issue, la doc y el código, y arma el plan en bloques. Claude te lo explica en el chat y espera tu OK. Si el issue tiene bloqueos abiertos, frena antes.
  2. Por cada bloque, el `dev` lo implementa con sus tests. Claude revisa el diff, te lo muestra y espera tu OK antes del commit.
  3. Al final, el `reviewer` revisa todo y Claude abre el PR.
- **«Sigamos con el 12»** retoma un issue empezado: el plan queda guardado como comentario en el issue, y los bloques hechos salen de los commits de la rama.
- **«Tengo una idea…»** o **«¿qué te parece si…?»** piensa la idea con vos: da 2 o 3 enfoques con una recomendación y redacta el issue, que crea solo con tu OK.
- También están como comandos: `/codev:implement <n>` y `/codev:propose <idea>`.
- `/codev:new-project`, en un repo vacío o recién creado, pregunta el nombre, dónde vive la doc y el stack. Después crea las plantillas de issues y PR, el hook `pre-push`, `docs/flujo-de-trabajo.md`, el ADR 0000, el `CLAUDE.md` base y `.claude/settings.json` con codev activado. En un repo vacío hace el primer commit y el push lo hacés vos; si el repo ya tiene commits, abre un PR. Termina con la lista de lo que hay que configurar a mano en GitHub.
- El `reviewer` también se lo podés pedir vos («revisá la rama con codev:reviewer»). Devuelve una tabla de hallazgos y un veredicto, sin tocar archivos.

## Actualizar

Los catálogos de terceros no se actualizan solos. Activá la actualización automática en `/plugin` → Marketplaces, o corré:

```bash
claude plugin update codev@bfchristian
```

## Desarrollar en local

Agregá el catálogo desde tu clon e instalá el plugin:

```bash
claude plugin marketplace add <ruta-a-tu-clon-de-codev>
claude plugin install codev@bfchristian
```

Con el catálogo en una ruta local, Claude Code lee los archivos del clon: los cambios se cargan con `/reload-plugins` o en la próxima sesión, sin subir la versión.

Para volver a la versión publicada:

```bash
claude plugin marketplace remove bfchristian
claude plugin marketplace add BFChristian/codev
claude plugin install codev@bfchristian
```

Las guardas se prueban en un repo de prueba, no en un proyecto que ya tenga el `deny` de respaldo en `.claude/settings.json`, porque ese `deny` frena antes que el hook.

## Probar

```bash
node --test                   # tests de las guardas, de new-project y de los subagentes y skills
claude plugin validate .      # valida el catálogo y el plugin
```

Los dos corren en CI en cada PR. El CI instala una versión fija de Claude Code, para que una versión nueva no rompa el check sin que cambie nada en el repo. Para subirla, cambiá el número en `.github/workflows/ci.yml` (`npm install -g @anthropic-ai/claude-code@<versión>`) y fijate que el check `claude plugin validate` siga en verde.

## Licencia

MIT. Ver [LICENSE](LICENSE).

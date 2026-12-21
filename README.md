# codev

Suite de Claude Code para programar con un co-desarrollador: plan antes de codear, opciones, un aviso por paso e informe al cerrar. Es un plugin con un estilo de salida, skills, un subagente revisor y guardas que protegen `main`.

**Estado:** v0.3.2, estable. El diseño está en [docs/diseno.md](docs/diseno.md).

## Qué trae

| Pieza | Cómo se usa | Qué hace |
| --- | --- | --- |
| Estilo `codev` | Se activa solo | Plan, opciones, un aviso por paso, informe y próximos pasos |
| `/codev:implementar <n>` | Vos | Lleva un issue de punta a punta hasta el PR |
| `/codev:proponer <idea>` | Vos o Claude | Piensa una idea con 2 o 3 enfoques y redacta el issue |
| `codev:revisor` | Claude, antes del PR | Revisión independiente del diff |
| `/codev:nuevo-proyecto` | Vos | Prepara un repo nuevo con el mismo flujo: plantillas, `CLAUDE.md` y protecciones de `main` |
| Guardas | Siempre | Frenan el push a `main`, el force push, los commits en `main` y el merge de PR |

## Instalar

```bash
claude plugin marketplace add BFChristian/codev
claude plugin install codev@bfchristian
```

Al abrir una sesión nueva, `/output-style` muestra `codev:codev` activo.

## Usar

- `/codev:implementar 12` lleva el issue #12 hasta el PR. Frena si el issue tiene bloqueos abiertos, y antes de tocar archivos muestra el plan y espera tu OK.
- `/codev:proponer <idea>` piensa la idea con vos: da 2 o 3 enfoques con una recomendación y redacta el issue, que crea solo con tu OK. Claude también la usa solo cuando le decís «tengo una idea» o «qué te parece si…».
- `/codev:nuevo-proyecto`, en un repo vacío o recién creado, pregunta el nombre, dónde vive la doc y el stack. Después crea las plantillas de issues y PR, el hook `pre-push`, `docs/flujo-de-trabajo.md`, el ADR 0000, el `CLAUDE.md` base y `.claude/settings.json` con codev activado. En un repo vacío hace el primer commit y el push lo hacés vos; si el repo ya tiene commits, abre un PR. Termina con la lista de lo que hay que configurar a mano en GitHub.
- `codev:revisor` revisa la rama contra su issue y el `CLAUDE.md` del proyecto. Lo llama `implementar` antes del PR, y también se lo podés pedir vos («revisá la rama con codev:revisor»). Devuelve una tabla de hallazgos y un veredicto, sin tocar archivos.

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
node --test                   # tests de las guardas y de nuevo-proyecto
claude plugin validate .      # valida el catálogo y el plugin
```

Los dos corren en CI en cada PR. El CI instala una versión fija de Claude Code, para que una versión nueva no rompa el check sin que cambie nada en el repo. Para subirla, cambiá el número en `.github/workflows/ci.yml` (`npm install -g @anthropic-ai/claude-code@<versión>`) y fijate que el check `claude plugin validate` siga en verde.

## Licencia

MIT. Ver [LICENSE](LICENSE).

# codev

Suite de Claude Code para programar con un co-desarrollador: plan antes de codear, opciones, un aviso por paso e informe al cerrar. Es un plugin con un estilo de salida, skills, un subagente revisor y guardas que protegen `main`.

**Estado:** en construcción, hacia la v0.1. El diseño está en [docs/diseno.md](docs/diseno.md).

## Qué trae

| Pieza | Cómo se usa | Qué hace |
| --- | --- | --- |
| Estilo `codev` | Se activa solo | Plan, opciones, un aviso por paso, informe y próximos pasos |
| `/codev:implementar <n>` | Vos | Lleva un issue de punta a punta hasta el PR |
| `/codev:proponer <idea>` | Vos o Claude | Piensa una idea con 2 o 3 enfoques y redacta el issue |
| `codev:revisor` | Claude, antes del PR | Revisión independiente del diff |
| `/codev:nuevo-proyecto` | Vos | Prepara un repo nuevo con el mismo flujo |
| Guardas | Siempre | Frenan el push a `main`, el force push, los commits en `main` y el merge de PR |

## Instalar (desde la v0.1)

```bash
claude plugin marketplace add BFChristian/codev
claude plugin install codev@bfchristian
```

Al abrir una sesión nueva, `/output-style` muestra `codev:codev` activo.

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
node --test                   # tests de las guardas
claude plugin validate .      # valida el catálogo y el plugin
```

Los dos corren en CI en cada PR.

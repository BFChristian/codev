# {{proyecto}} · reglas para Claude Code

## Contexto

- {{descripcion}}
- Idioma: docs, issues, commits, PR y textos de la interfaz en {{idioma}}. Identificadores de código en inglés.
- Países: {{paises}}. De acá salen las reglas de datos personales de `codev:standards`.

## Antes de tocar código

1. Trabajá siempre desde un issue. Leé el issue completo y la doc de su sección «Documentación».
2. La doc del producto vive en {{doc}} ({{doc_url}}) y es la fuente del qué y el porqué. Si no podés leerla, pedile a Christian lo que falte. No inventes reglas de producto.
3. Si el issue contradice la doc o una decisión registrada, frená y preguntá.

## Flujo: el de codev, con estas diferencias

- Guía completa: `docs/flujo-de-trabajo.md`.
- Los escenarios Gherkin del issue se cubren con tests unitarios. Las pruebas de punta a punta van en otro repo.
- Áreas de commit: se definen cuando exista el código.

## Convenciones

- Ningún secreto en el repo: los `.env` quedan ignorados y las variables se documentan en un `.env.example`.

## Stack

{{stack}}

## Comandos

Se completan cuando exista el código: lint, typecheck y tests.

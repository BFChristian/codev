---
name: standards
description: Listas cortas de buenas prácticas por tema - diseño (SOLID), seguridad, datos personales, tests, API y base, accesibilidad.
when_to_use: Al planificar, escribir o revisar código que toque uno de esos temas, o cuando Christian pide revisar algo contra las buenas prácticas.
argument-hint: "[tema o archivos]"
---

Cada tema es un archivo corto en `${CLAUDE_SKILL_DIR}/temas/`. Leé solo los que toca el cambio: casi nunca son todos.

| Tema | Archivo | Cuándo |
| --- | --- | --- |
| Diseño | `diseno.md` | Un módulo, clase o interfaz nueva, un refactor, o lógica que crece |
| Seguridad | `seguridad.md` | Login, sesiones, permisos, entrada de usuarios, archivos, secretos, llamadas a otros servicios |
| Datos personales | `datos-personales.md` | Se piden, guardan, muestran, exportan, borran o mandan afuera datos de personas, o hay cookies y analítica |
| Tests | `tests.md` | Lógica nueva, un bug o un cambio en tests que ya existen |
| API y base de datos | `api-y-datos.md` | Un endpoint, un evento, un esquema, una consulta o una migración |
| Accesibilidad | `accesibilidad.md` | Pantallas, formularios o componentes de interfaz |

## Cómo se usan

- **Gana el proyecto.** Si su `CLAUDE.md` o un ADR dice otra cosa, seguí eso. Lo que ya controla el linter no se revisa acá.
- **Aplicá solo las reglas que tocan el cambio.** No reescribas código que el encargo no toca para cumplir una: anotalo como mejora.
- **Nombrá la regla por su código** (`SEG-3`) cuando explique una decisión o un hallazgo.
- **Si una regla no se puede cumplir** o choca con el issue, no la saltees en silencio: es una duda para Christian.
- **No son asesoramiento legal.** Las leyes cambian: cada archivo tiene su fecha de revisión y sus fuentes. Ante un caso dudoso, mirá la fuente y proponé consultarlo.

Si Christian pide una revisión, devolvé una tabla: Regla · Archivo:línea · Hallazgo · Sugerencia. Solo lo que no se cumple.

---
name: propose
description: Piensa una idea con Christian antes de que exista el issue, con 2 o 3 enfoques y una recomendación.
when_to_use: Cuando Christian dice «tengo una idea» o «qué te parece si…».
argument-hint: "<idea>"
---

Idea: `$ARGUMENTS`. Si está vacío, la idea es lo que Christian acaba de contar.

Esta skill no escribe código ni edita archivos. Como mucho, termina en un issue creado con su OK. Si Christian ya sabe lo que quiere, usá `codev:implement`.

1. **Entendé la idea.** Si falta algo clave, hacé hasta 3 preguntas, con el diálogo de opciones cuando se pueda, y esperá las respuestas.
2. **Mirá el repo y la doc del proyecto relacionada, sin leer todo:** el `CLAUDE.md`, las secciones de la doc que toca la idea y el código que cambiaría.
3. **Mostrá 2 o 3 enfoques en una tabla:**

   | Enfoque | Cómo | A favor | En contra | Esfuerzo (1 · 2 · 3 · 5 · 8) | Riesgo |
   | --- | --- | --- | --- | --- | --- |

4. **Recomendá uno**, con el porqué, y decí qué falta decidir. Si la idea toca datos personales, seguridad o un contrato, mirá ese tema de `codev:standards` y sumá al riesgo lo que aplique.
5. **Si Christian elige uno, redactá el issue** con la plantilla del repo (`.github/ISSUE_TEMPLATE/`). Si el repo no tiene plantilla, usá las mismas partes: una historia con Gherkin (como dice `codev:bdd`) o una tarea con «Listo cuando», el link a la doc y el fuera de alcance. Mostralo completo y preguntá si lo creás y lo implementás, o solo lo creás. Crealo con `gh issue create` solo con su OK. Si dijo que lo implementes, seguí con `codev:implement`: ese OK alcanza.

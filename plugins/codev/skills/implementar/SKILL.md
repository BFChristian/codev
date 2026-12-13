---
name: implementar
description: "Implementa un issue de GitHub de punta a punta con el flujo de codev. Uso: /codev:implementar <n>"
argument-hint: "<n>"
disable-model-invocation: true
---

Issue a implementar: `$ARGUMENTS`. Si está vacío o no es un número, pedile el número a Christian y no sigas.

El estilo `codev` define cómo se cuenta cada paso: el plan antes de editar, un aviso por paso y el informe al cerrar. En los comandos, `<n>` es el número del issue.

1. **Leé el `CLAUDE.md` del proyecto.** Sus reglas ganan sobre las de este flujo. Tomá de ahí los comandos de lint, typecheck y tests, la carpeta de los `.feature`, las áreas de commit y la Definition of Done.
2. **Leé el issue y lo que lo rodea:**
   - El issue con sus etiquetas y comentarios: `gh issue view <n> --json title,state,labels,body,comments`. No uses `--comments`: fuera de una terminal muestra solo los comentarios, y si no hay, nada.
   - Sus bloqueos: `gh api repos/{owner}/{repo}/issues/<n>/dependencies/blocked_by --jq '.[] | [.number, .state, .title] | @tsv'`. `gh` completa `{owner}` y `{repo}` con el repo actual. Solo cuentan los que están en `open`.
   - La doc que enlaza: las secciones que nombra, sin leer todo.

   Frená sin crear la rama ni editar nada, y decí por qué, si:
   - Tiene bloqueos abiertos. Nombralos: `#<n> · <título>`.
   - Tiene la etiqueta `decisión`. Primero hay que decidir.
   - Contradice su doc. Mostrá dónde y preguntá cuál vale.
3. **Mostrá el plan** como dice el estilo, con opciones si las hay, y esperá el OK. Hasta entonces no crees la rama ni edites archivos.
4. **Actualizá `main` y creá la rama** `<tipo>/<n>-<slug>`: `git switch main`, `git pull --ff-only` y `git switch -c <rama>`. El tipo es el del commit convencional (`feat`, `fix`, `docs`…).
5. **Antes del código, pasá los Gherkin del issue al `.feature`**, en la ruta que indique el `CLAUDE.md`. Si el issue no trae Gherkin, salteá este paso. Si los trae y el `CLAUDE.md` no indica la ruta, preguntá.
6. **Implementá por pasos**, con un aviso por paso.
7. **Corré lint, typecheck y tests** con los comandos del `CLAUDE.md`. Si algo falla, arreglalo o explicá por qué no.
8. **Llamá al subagente `codev:revisor`** con el número del issue. Resolvé cada hallazgo o explicá por qué no. Si cambiaste código, volvé a correr el paso 7.
9. **Hacé commits convencionales** con el número del issue (`feat(<área>): <qué> (#<n>)`). Hacé push de la rama (`git push -u origin <rama>`) y abrí el PR con `gh pr create`. El título del PR también es un commit convencional con el número del issue, porque el merge con squash lo deja como commit en `main`. Usá la plantilla del repo (`.github/pull_request_template.md`) si existe, y poné `Closes #<n>`. Nunca mergees: el merge lo hace Christian.
10. **Cerrá con el informe del estilo** y pasalo también al PR.

Si el trabajo crece más de lo previsto, frená y proponé partir el issue en sub-issues.

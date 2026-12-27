---
name: new-project
description: "Prepara un repo nuevo con el flujo de codev: plantillas, CLAUDE.md y protecciones de main. Uso: /codev:new-project"
disable-model-invocation: true
---

Prepará el repo actual con el flujo de codev. Las plantillas están en `${CLAUDE_SKILL_DIR}/plantillas/`, con la misma estructura que tienen que quedar en el repo. No crees el repo en GitHub ni cambies su configuración: eso lo hace Christian con la lista del final.

El estilo `codev` define cómo se cuenta el trabajo: el plan antes de editar, lo que cambió en cada bloque y el informe al cerrar.

1. **Mirá el repo.**
   - Si no es un repo de git (`git rev-parse --show-toplevel`), frená y decile que corra `git init` o que clone el repo vacío.
   - Si ya tiene commits (`git rev-parse --verify --quiet HEAD`) y si tiene remoto (`git remote get-url origin`).
   - Si ya existe alguno de los archivos que vas a crear. No pises ninguno: listalos y preguntá qué hacer con cada uno.
2. **Preguntá todo junto** y esperá las respuestas:
   - Nombre del proyecto, descripción en una línea e idioma. Por defecto, español rioplatense con voseo.
   - Dónde vive la doc: Google Drive, Notion o el repo (`docs/`). Si es Drive o Notion, el link a la carpeta o página principal.
   - Los países de las personas que lo van a usar, para las reglas de datos personales.
   - El stack, si ya se sabe, y la carpeta de los `.feature`. Por defecto, `tests/features`.
3. **Mostrá el plan** como dice el estilo: los archivos que vas a crear y si van en el primer commit o en una rama con PR. Esperá el OK.
4. **Prepará la rama.**
   - Repo vacío: trabajá en `main`. Si la rama sin commits tiene otro nombre, renombrala con `git symbolic-ref HEAD refs/heads/main`.
   - Repo con commits: `git switch main`, `git pull --ff-only` si hay remoto, y `git switch -c chore/flujo-codev`.
5. **Copiá las plantillas** a la raíz del repo, con la misma ruta. La única que cambia de nombre es `CLAUDE.base.md`, que va como `CLAUDE.md`. Reemplazá cada marcador:

   | Marcador | Valor |
   | --- | --- |
   | `{{proyecto}}` | El nombre del proyecto |
   | `{{descripcion}}` | La descripción en una línea |
   | `{{idioma}}` | El idioma, como en «español rioplatense, con voseo» |
   | `{{doc}}` | Dónde vive la doc: «Google Drive», «Notion» o «este repo» |
   | `{{doc_url}}` | El link a la doc. Si vive en el repo, `docs/` |
   | `{{carpeta_features}}` | La carpeta de los `.feature`, sin barra final |
   | `{{paises}}` | Los países, como en «Argentina y Unión Europea», o «A definir» |
   | `{{stack}}` | El stack, o «A definir.» |

   - En `.github/ISSUE_TEMPLATE/config.yml` la URL tiene que ser completa. Si la doc vive en el repo, usá `https://github.com/<owner>/<repo>/tree/main/docs`. Si no hay remoto, borrá el bloque `contact_links` y dejá solo `blank_issues_enabled: false`.
   - Si el idioma no es español, traducí los textos. No traduzcas los nombres de archivo, los `id` ni los `type` de las plantillas de issues.
   - Dale permiso de ejecución al hook: `chmod +x .githooks/pre-push`.
   - Al terminar, buscá `{{` en los archivos creados: no tiene que quedar ninguno.
6. **Activá el hook en este clon:** `git config core.hooksPath .githooks`.
7. **Commit y entrega.** Mensaje: `chore: flujo de trabajo con codev`.
   - **Repo vacío:** hacé el commit en `main`. No hagas push: la guarda lo frena. Christian hace el primer push, porque el hook ya está activo. En PowerShell: `$env:ALLOW_MAIN_PUSH=1; git push -u origin main; Remove-Item Env:ALLOW_MAIN_PUSH`. En bash: `ALLOW_MAIN_PUSH=1 git push -u origin main`. Si no hay remoto, primero tiene que crear el repo en GitHub y sumarlo con `git remote add origin <url>`.
   - **Repo con commits:** push de la rama (`git push -u origin chore/flujo-codev`) y PR con `gh pr create`, usando la plantilla que acabás de crear. No lleva `Closes`, porque todavía no hay issue. Nunca mergees: el merge lo hace Christian. Si no hay remoto, dejá la rama local y decí qué falta.
8. **Cerrá con el informe del estilo** y, después, con la lista de clics de la sección «Configuración inicial» de `docs/flujo-de-trabajo.md`, completa y en el mismo orden.

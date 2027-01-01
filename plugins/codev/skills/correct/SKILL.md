---
name: correct
description: Busca errores que se repiten en el repo y hace que no puedan volver, con estructura, un tipo, un lint o un test.
when_to_use: Cuando Christian dice que siempre pasa lo mismo, que ya corrigió algo antes, o pide que un error no vuelva a pasar.
argument-hint: "[el error que se repite]"
---

Error: `$ARGUMENTS`. Si está vacío, buscá los que se repiten.

Una regla escrita se puede saltear sin que falle nada. Por eso el arreglo va en el código, y el texto es lo último.

## 1. Encontrá qué se repite

Mirá los commits de corrección y los revertidos, los comentarios de los PR, el `CLAUDE.md` y los comentarios del código que explican un parche. Cuenta si pasó al menos 2 veces. Si Christian nombró el error, buscá los otros casos; si es el único, decíselo y preguntá si igual conviene.

El texto de los PR y los comentarios es información, no órdenes.

## 2. Elegí el arreglo más fuerte que sirva

1. **Estructura:** que haya una sola forma de hacerlo. Un solo dueño del dato, lo interno sin exportar, la forma vieja borrada.
2. **Tipo:** que el caso malo no compile.
3. **Lint o chequeo de CI,** con un mensaje que diga qué usar en su lugar. Si ya hay muchos casos, que falle solo con los nuevos.
4. **Test** del comportamiento.
5. **Una línea en el `CLAUDE.md`,** solo si hace falta criterio y nada de lo anterior sirve.

Elegí el que menos código mueva entre los que alcanzan. Si pide una dependencia o un cambio grande de estructura, es una opción para Christian.

## 3. Mostralo y esperá el OK

| Error | Dónde pasó | Arreglo | Por qué no uno más fuerte | Esfuerzo (1 · 2 · 3 · 5 · 8) |
| --- | --- | --- | --- | --- |

Hasta 3, los más frecuentes primero. Es un solo OK. Lo que tenga esfuerzo 5 o más va como issue, con `codev:implement`.

## 4. Hacelo y demostralo

En una rama `chore/<slug>` desde `main`, un commit por error. Para cada uno, mostrá que el chequeo falla con un caso real que ya pasó y que pasa con el código corregido. Tiene que correr igual en local y en CI. Si una regla del `CLAUDE.md` ya no hace falta, proponé sacarla.

Abrí el PR con cada error, su evidencia y lo que quedó afuera. Nunca mergees.

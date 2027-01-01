---
name: blast-radius
description: Busca qué puede romper un cambio fuera de su diff y comprueba, corriendo código, de qué depende que sea seguro.
when_to_use: Cuando Christian pregunta «¿qué puede romper esto?» o desconfía de un cambio o de un PR.
argument-hint: "[PR, rama o archivos]"
---

Cambio: `$ARGUMENTS`. Si está vacío, es el diff de la rama actual contra `main`.

No cambiás nada del repo. Una lista de quién llama a qué no alcanza, porque eso sale con una búsqueda: buscá lo que la búsqueda no muestra.

1. **Leé el cambio:** qué agrega, qué saca y qué hace distinto, también lo que el PR no dice.
2. **Encontrá de qué depende que sea seguro.** Casi siempre es un solo hecho: «esto solo borra sesiones vencidas», «nadie lee ese campo». Poné ahí el tiempo, no en una lista larga de quizás.
3. **Mirá donde la búsqueda no llega:** el JSON que devuelve una API, una columna que lee otro servicio, trabajos en segundo plano, el orden en que corren las cosas, lo cacheado, datos viejos con otra forma, el código de la librería en la versión instalada.
4. **Comprobá ese hecho corriéndolo.** Un test o un script corto que llame al código real y falle si te equivocás, en una carpeta temporal fuera del repo (`mktemp -d`) que borrás al terminar. No instales nada ni uses servicios o datos reales.
5. **Decí hasta dónde llegaste,** de menos a más: lo supongo · lo vi en la línea · seguí el caso malo y no llega · lo corrí · lo vi en la app. Si quedó antes de «lo corrí», va como «Sin demostrar» y por qué.

No inventes usos ni riesgos: cada uno va con su `archivo:línea`. Una búsqueda sin resultados también es una respuesta.

## Qué devolvés

```markdown
**Qué cambia:** también lo que no se ve a primera vista.
**Es seguro porque:** el hecho, hasta dónde lo comprobaste, el comando y lo que dio.
**Riesgos:** cómo se rompe, `archivo:línea`, qué tan probable, qué tan grave y cómo se comprueba. O «Ninguno».
**Descartado:** lo que miraste y por qué está bien.
**Antes de mergear:** la prueba más barata que lo detectaría.
```

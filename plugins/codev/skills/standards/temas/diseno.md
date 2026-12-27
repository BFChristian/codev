# Diseño

Revisado: 2026-12-27

La meta es código fácil de entender y de cambiar. SOLID es una ayuda para llegar ahí, no un fin: aplicalo donde hay un problema que resuelve.

## Reglas

- **DIS-1 · Simple primero.** Resolvé el problema de hoy. Nada de parámetros, capas ni opciones para un futuro que nadie pidió.
- **DIS-2 · Una responsabilidad (S).** Un módulo cambia por un solo motivo. Señal: para describirlo hace falta un «y», o mezcla reglas de negocio con HTTP, SQL o pantalla.
- **DIS-3 · Abierto a extender (O).** Si sumar un caso obliga a tocar el mismo `if` o `switch` en varios lugares, juntalo en uno. Con un solo lugar y pocos casos, el `switch` está bien.
- **DIS-4 · Sustituible (L).** Una implementación cumple todo lo que promete su interfaz: no tira «no soportado», no pide más ni devuelve menos.
- **DIS-5 · Interfaces chicas (I).** Quien usa una interfaz no depende de métodos que no llama.
- **DIS-6 · Depender de lo propio (D).** Las reglas de negocio no importan el framework, el ORM ni un SDK externo: los reciben. No hace falta una interfaz para algo estable o con una sola implementación, salvo que haya que aislarlo en los tests.
- **DIS-7 · Duplicar antes que abstraer mal.** Dos copias parecidas se pueden dejar. Abstraé cuando ya se ve qué tienen en común, y si una abstracción se llena de banderas, deshacela.
- **DIS-8 · Composición antes que herencia.** Heredá solo si se cumple DIS-4.
- **DIS-9 · Nombres del dominio.** Dicen qué es o qué hace, con las palabras del issue y la doc.
- **DIS-10 · Comentarios con el porqué.** Si hace falta explicar qué hace el código, simplificalo.
- **DIS-11 · Errores a la vista.** Nunca un `catch` vacío. Se manejan donde se puede hacer algo; si no, suben con contexto.
- **DIS-12 · Seguí lo que hay.** El código nuevo usa los patrones y las librerías del repo. Otro patrón es una decisión para proponer.

## Fuentes

- [Google: qué mirar en una revisión de código](https://google.github.io/eng-practices/review/reviewer/looking-for.html)
- [Fowler: Yagni](https://martinfowler.com/bliki/Yagni.html) y [DIP en la práctica](https://martinfowler.com/articles/dipInTheWild.html)
- [Sandi Metz: la abstracción equivocada](https://sandimetz.com/blog/2016/1/20/the-wrong-abstraction)

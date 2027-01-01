---
name: bdd
description: Escribe los escenarios Gherkin del issue y los cubre con tests unitarios, sin cambiar lo que Christian aprobó.
when_to_use: Cuando un issue trae Gherkin, o cuando Christian pide escribir escenarios o cubrirlos con tests.
argument-hint: "[n del issue]"
---

Los escenarios del issue son los criterios que Christian aprobó. Por eso **nadie los cambia para que un test pase.**

codev los cubre con tests unitarios. Las pruebas de punta a punta se hacen en otro repo: acá no se escriben, no se abre un navegador ni se suma una herramienta para eso. Si el `CLAUDE.md` del proyecto pide otra cosa, como pasar los escenarios a un `.feature`, gana el proyecto.

## Escribir los escenarios

Al redactar un issue o si falta alguno:

- Uno por regla o resultado, con un nombre que diga qué se espera.
- `Dado` el punto de partida, `Cuando` una sola acción, `Entonces` lo que el usuario ve. En el idioma del proyecto.
- En palabras de quien usa la app: nada de botones por su id, rutas ni tablas de la base. Así sirven también para las pruebas del otro repo.
- Con ejemplos concretos («3 fotos», no «varias»). Si cambia solo el dato, un `Esquema del escenario`.
- El camino feliz, el error y quién no puede. Un dato que nadie definió es una duda de negocio: se pregunta, no se inventa.

## Cubrirlos con tests unitarios

1. **Separá qué se puede probar acá.** La regla de adentro del escenario (un límite, un cálculo, un permiso, un mensaje de error) va en un test unitario. Lo que depende de varias partes juntas, como navegar, el login real o que se vea bien, queda para punta a punta.
2. **Con su bloque:** cada bloque trae los tests de los escenarios que completa. El plan dice cuáles van en cuál.
3. **Primero en rojo:** escribí el test y corrélo antes del código. Tiene que fallar porque la función no está, no por un error del test. Después, el código, y de nuevo hasta que pase.
4. **Que se encuentren:** el nombre del test dice el escenario que cubre. Usá la herramienta de tests que ya tiene el proyecto.
5. **No fuerces:** si para probarlo hay que simular casi todo, ese test no demuestra nada. Dejalo para punta a punta.

## Lo que no se hace

- Cambiar o borrar un escenario aprobado, ni aflojar el test que lo cubre. Si está mal o no se puede cumplir, es una duda de negocio. Si Christian lo cambia, se cambia primero en el issue.
- Decir que un escenario está cubierto si el test prueba solo una parte: decí qué parte falta.

Al terminar, cada escenario del issue va con su test, cómo falló y cómo pasa, o con **«Punta a punta»** y qué hay que probar afuera.

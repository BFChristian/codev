---
name: bdd
description: Convierte los escenarios Gherkin del issue en tests que se corren, sin cambiar lo que Christian aprobó.
when_to_use: Cuando un issue trae Gherkin, o cuando Christian pide escribir escenarios o pasarlos a tests.
argument-hint: "[n del issue]"
---

Los escenarios del issue son lo que Christian aprobó y la prueba de que la feature está. Por eso **nadie los cambia para que un test pase.**

## Escribir los escenarios

Al redactar un issue o si falta alguno:

- Uno por regla o resultado, con un nombre que diga qué se espera.
- `Dado` el punto de partida, `Cuando` una sola acción, `Entonces` lo que el usuario ve. En el idioma del proyecto (`# language: es`, si es español).
- En palabras de quien usa la app: nada de botones por su id, rutas ni tablas de la base.
- Con ejemplos concretos («3 fotos», no «varias»). Si cambia solo el dato, un `Esquema del escenario`.
- El camino feliz, el error y quién no puede. Un dato que nadie definió es una duda de negocio: se pregunta, no se inventa.

## Pasarlos a tests

1. **Herramienta:** la que diga el `CLAUDE.md` del proyecto. Si no hay ninguna, es una duda técnica del plan. En TypeScript con web, la recomendada es `playwright-bdd`; es una dependencia nueva, así que va nombrada en el plan. Si el proyecto tiene instalada su skill, seguila para los detalles.
2. **Copiá el escenario tal cual** a `<carpeta de los .feature>/<n>-<slug>.feature`. La carpeta sale del `CLAUDE.md`.
3. **Con su bloque:** cada bloque trae los escenarios que completa, así el repo queda andando en cada commit. El plan dice cuáles van en cuál.
4. **Primero en rojo:** escribí los pasos y corré el escenario antes del código. Tiene que fallar porque la función no está, no por un error del test. Después, el código, y de nuevo hasta que pase.
5. **Pasos cortos y reusables:** buscá uno que ya exista antes de escribir otro. La lógica va en funciones de ayuda, no en el paso. Buscá los elementos por rol o etiqueta, y nunca esperes un tiempo fijo.
6. **El nivel más barato que alcanza:** los flujos principales, en el navegador. Las reglas y los permisos pueden correr contra la API con el mismo escenario.

## Lo que no se hace

- Cambiar, borrar o saltear un escenario aprobado (`@skip`, `@fixme`, `@only`), ni aflojar su `Entonces`. Si está mal o no se puede cumplir, es una duda de negocio. Si Christian lo cambia, se cambia primero en el issue.
- Un paso que no comprueba nada, o que comprueba algo distinto de lo que dice.
- Sumar escenarios que cambien el alcance. Los casos técnicos van en tests comunes.

Al terminar: cada escenario del issue, su archivo, cómo falló y cómo pasa.

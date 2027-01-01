# Tests

Revisado: 2026-12-27

## Reglas

- **TES-1 · Comportamiento, no implementación.** El test mira lo que se ve desde afuera. Un refactor que no cambia el comportamiento no lo rompe.
- **TES-2 · Tiene que poder fallar.** Si rompés el código que cubre, el test falla. Uno que pasa siempre no sirve.
- **TES-3 · Un bug empieza por su test.** Primero uno que lo reproduce y falla; después, el arreglo.
- **TES-4 · No aflojar.** Nunca borrar un test, relajar una aserción, saltearlo o subir un timeout para que pase. Si el test está mal, es una duda, con el porqué.
- **TES-5 · Casos borde.** Vacío, uno, muchos, límites, inválido, sin permiso y el error de lo que se llama afuera.
- **TES-6 · Permisos.** Lo que tiene dueño o rol lleva un test de quien no puede.
- **TES-7 · Pocos mocks.** Se simula lo de afuera (red, reloj, pagos), no el código propio ni lo que se está probando.
- **TES-8 · Independientes y repetibles.** Sin depender del orden, la hora, la red ni datos de otro test. Uno intermitente se arregla, no se reintenta.
- **TES-9 · El nivel más barato que alcanza.** Lógica en unitarios. Consultas y contratos en integración, si el proyecto ya los usa. Los de punta a punta van en su propio repo, para los flujos que no pueden fallar.
- **TES-10 · Se leen solos.** El nombre dice la regla y el resultado esperado, y los datos muestran solo lo que importa.

## Fuentes

- [Google: tests en una revisión de código](https://google.github.io/eng-practices/review/reviewer/looking-for.html)
- [VS Code: revisar que el agente no haya aflojado tests](https://code.visualstudio.com/docs/agents/best-practices.md)

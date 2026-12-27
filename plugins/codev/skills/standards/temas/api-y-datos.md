# API y base de datos

Revisado: 2026-12-27

## Reglas

- **API-1 · No romper a quien ya la usa.** Sumar un campo opcional se puede. Sacar, renombrar, cambiar el tipo o volver obligatorio un campo es una decisión de contrato: frená y preguntá.
- **API-2 · Cambios en tres pasos.** Expandir (conviven lo viejo y lo nuevo), migrar y, en otro despliegue, sacar lo viejo. Vale para la API y para el esquema.
- **API-3 · Errores parejos.** Un solo formato, con el código HTTP correcto y un mensaje útil, sin detalles internos. Si el proyecto no tiene uno, proponé RFC 9457 (`application/problem+json`).
- **API-4 · Listas con tope.** Toda lista se pagina y tiene un máximo. Para muchos datos o que cambian seguido, cursor antes que offset.
- **API-5 · Repetir no duplica.** Un reintento de un pago, un alta o un webhook no lo hace dos veces: clave de idempotencia o restricción única.
- **API-6 · Llamadas a otros servicios.** Con timeout, reintentos acotados con espera creciente y un plan para cuando no contestan.
- **API-7 · Las reglas, también en la base.** `NOT NULL`, claves foráneas, únicos y checks. Validar solo en el código no alcanza con dos pedidos a la vez.
- **API-8 · Transacciones.** Lo que tiene que pasar todo junto va en una, corta y sin llamadas de red adentro.
- **API-9 · Concurrencia.** Leer, decidir y escribir necesita un bloqueo, una versión o una escritura atómica.
- **API-10 · Consultas.** Sin N+1, trayendo solo las columnas que se usan y con índice para lo que se filtra y ordena en tablas grandes.
- **API-11 · Migraciones seguras.** Probadas con datos parecidos a los reales, con vuelta atrás o el motivo de que no la haya, y sin bloquear una tabla grande. Una ya aplicada no se edita: se suma otra.
- **API-12 · Borrar datos.** Una migración o un script que borra o pisa datos es delicado: decí cuántas filas toca y pedí el OK.
- **API-13 · Tipos correctos.** Plata en decimal o en centavos enteros, nunca en coma flotante. Fechas en UTC con su zona, y la zona del usuario al mostrarlas.

## Fuentes

- [Fowler: cambio en paralelo](https://martinfowler.com/bliki/ParallelChange.html)
- [Zalando: guía de API REST](https://opensource.zalando.com/restful-api-guidelines/)
- [RFC 9457: detalles de problemas en API HTTP](https://datatracker.ietf.org/doc/html/rfc9457)

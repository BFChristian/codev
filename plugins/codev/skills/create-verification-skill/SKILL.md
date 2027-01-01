---
name: create-verification-skill
description: Arma o actualiza la guía del proyecto para abrir la app, usarla como un usuario y guardar evidencia (skill verify-<app>).
when_to_use: Cuando Christian pide que codev pueda probar la app de verdad («armá la guía para probar la app») o cuando la que existe quedó vieja.
argument-hint: "[app o función]"
---

Pedido: `$ARGUMENTS`.

Armás `.claude/skills/verify-<app>/` en el repo del proyecto: lo que un agente que nunca vio la app necesita para levantarla, usarla y demostrar que algo anda. Lo lee un agente en medio de una tarea, así que va corto y con comandos reales.

Si ya existe una, no hagas otra: actualizala (abajo). Solo cambiás esa carpeta, nunca el código de la app.

## 1. Averiguá en el repo

Preguntale a Christian solo lo que no puedas ver.

- **Qué se usa:** web, API, CLI, móvil. Si hay varias, elegí la principal y nombrá las otras.
- **Cómo arranca:** el comando documentado, puertos, variables, base y datos de prueba.
- **Cómo se maneja:** primero lo que ya tiene el repo (Playwright, Cypress, scripts). Si no hay nada, el navegador que tengas disponible, `curl` o la terminal. No sumes una dependencia sin su OK.
- **Qué se puede capturar:** pantallas, respuestas, logs, filas de la base.
- **Si se pueden correr dos a la vez** sin pisarse. Si no, decilo en la guía.

Si la app no arranca, frená y contá qué falta: una guía hecha sobre algo roto enseña pasos falsos.

## 2. Escribí la guía

`SKILL.md`, con `name: verify-<app>`, una `description` corta que diga qué app es y cuándo usarla, y estas secciones:

- **Arrancar:** el comando, desde una base vacía, con migraciones y datos de prueba, y cómo saber que ya se puede usar. Que responda el puerto no alcanza.
- **Chequear:** una prueba rápida, de solo lectura, de que es la versión correcta y es la tuya.
- **Usar:** los pasos con selectores y comandos reales. Mejor roles, etiquetas y rutas que coordenadas.
- **Evidencia:** qué guardar y dónde, en una carpeta que no se commitea. Se recorre el camino real del usuario, se captura la acción y el resultado, y se mira también lo que no se ve: la fila creada, el mail en cola.
- **Limpiar:** cómo bajar lo que se levantó, por su id y nunca por nombre de proceso. La evidencia queda.

Nunca escribas contraseñas, tokens ni datos personales: nombrá la variable de entorno. Todo corre en local, con datos de prueba, nunca contra producción.

## 3. Sumá el mapa de funciones

`features/README.md` con el índice y un archivo por función. Empezá con las 3 a 5 principales:

```markdown
# <Función>
Qué es, para quien la usa.
## Cómo se llega
Todas las entradas: menú, link, atajo.
## Cómo se recorre
Los pasos y qué se tiene que ver al final.
## Ojo con
Lo que hace falta antes y las trampas conocidas.
```

Si una función falla, anotalo y contáselo a Christian: no aflojes los pasos para que pase.

## 4. Probala antes de entregarla

Seguí tu propia guía de punta a punta una vez: arrancar, chequear, recorrer una función, guardar evidencia y limpiar. Comprobá que la evidencia siga ahí. Lo que falle se corrige y se repite. Si no la pudiste correr, es un borrador y lo decís.

## Actualizar

Compará el mapa con el código: funciones nuevas, que cambiaron o que ya no están. Recorré en la app las que cambiaron; si Christian pide revisarla entera, todas. Si el mapa quedó viejo, corregilo. Si lo que anda mal es la app, no lo tapes en la guía: contalo.

## Entregar

Una rama `chore/verify-<app>` desde `main` y un PR con qué función probaste y qué no. Si te lo pidieron en medio de un issue, va en su rama. Nunca mergees.

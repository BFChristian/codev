# Seguridad

Revisado: 2026-12-27 · OWASP ASVS 5.0.0

## Reglas

- **SEG-1 · Validar en el servidor.** Toda entrada se valida ahí, por lista de lo permitido: tipo, largo, rango y formato. La validación del navegador es solo comodidad.
- **SEG-2 · Sin inyección.** Consultas con parámetros. Nada de armar SQL, comandos, rutas ni HTML pegando texto del usuario. Si hay que mostrar HTML, se sanea con una librería.
- **SEG-3 · Permiso en cada pedido.** El servidor verifica que esa persona pueda hacer eso sobre ese registro, no solo que tenga sesión. Por defecto, se niega.
- **SEG-4 · El dueño sale de la sesión.** Nunca de un `userId`, rol o precio que manda el cliente. Los campos que se pueden escribir van en una lista explícita.
- **SEG-5 · Contraseñas.** Hash con Argon2id (mínimo 19 MiB, 2 iteraciones, paralelismo 1). Mínimo 15 caracteres, u 8 con segundo factor; aceptar 64 o más; sin reglas de composición; rechazar las filtradas.
- **SEG-6 · Sesiones.** Cookie `HttpOnly`, `Secure` y `SameSite`. El identificador cambia al iniciar sesión y se invalida en el servidor al salir o cambiar la contraseña.
- **SEG-7 · CSRF y CORS.** Lo que cambia datos con cookie de sesión lleva protección CSRF. CORS con orígenes explícitos, nunca `*` con credenciales.
- **SEG-8 · Límites.** Tope de intentos en login, recuperación, registro y envíos de mail, y tope de tamaño en pedidos y archivos.
- **SEG-9 · Respuestas que no delatan.** El login y la recuperación contestan igual exista o no la cuenta. Un error no muestra el stack, la consulta ni rutas internas.
- **SEG-10 · Secretos.** Nunca en el repo, los logs ni el código que llega al navegador. Van en variables de entorno o un gestor. Si uno se filtró, se rota: borrarlo no alcanza.
- **SEG-11 · Archivos subidos.** Validar tipo real y tamaño, renombrar, guardar fuera de la carpeta pública y servir con el tipo correcto.
- **SEG-12 · URLs de afuera.** Si el servidor pide una URL que dio el usuario, lista de destinos permitidos y bloqueo de la red interna. Las redirecciones, igual.
- **SEG-13 · Criptografía conocida.** Librerías estándar, TLS siempre y azar criptográfico para tokens. Nunca un algoritmo propio.
- **SEG-14 · Dependencias.** Pocas, mantenidas, con lockfile y sin vulnerabilidades conocidas. Verificá que el paquete exista y sea el correcto antes de proponerlo.
- **SEG-15 · Registro.** Quedan los accesos, los rechazos y los cambios de permisos, sin contraseñas, tokens ni datos personales de más.

## Fuentes

- [OWASP ASVS](https://github.com/OWASP/ASVS) y su [índice de guías por capítulo](https://cheatsheetseries.owasp.org/IndexASVS.html)
- [OWASP: autenticación](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) y [guardado de contraseñas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)

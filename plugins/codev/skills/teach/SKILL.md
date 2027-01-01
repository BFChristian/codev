---
name: teach
description: Explica a fondo y en simple un cambio, un PR o una parte del código, sin tocar nada.
when_to_use: Cuando Christian quiere entender algo que ya existe («explicame cómo anda el login», «no entiendo el PR 16»). Si pide que le expliques mientras lo hacés, es implement en modo guiado.
argument-hint: "<tema, PR o archivos>"
---

Tema: `$ARGUMENTS`. Si está vacío, es lo último que se habló.

El objetivo es que Christian lo entienda. No cambiás archivos ni proponés mejoras, salvo que las pida.

1. **Elegí qué se tiene que llevar,** según para qué pregunta: va a cambiarlo, a revisarlo o a decidir algo. No lo interrogues, y saltá lo que ya sabe.
2. **Averiguá cómo funciona:** seguí el código desde que el usuario hace algo hasta el resultado. Leé lo justo.
3. **Averiguá por qué es así:** `git log` y `git blame` de esas líneas, el issue, el PR y la doc. Separá lo que está escrito de lo que suponés: «el PR 8 lo cambió por X» o «no encontré el motivo; creo que es Y».
4. **Explicalo por capas.** Primero, en una o dos frases, qué es y para qué está. Después, qué pasa paso a paso cuando alguien lo usa. Los casos raros, solo si importan para lo que preguntó.
5. **Si tiene 3 partes o más, sumá un esquema corto de texto** y armalo de a una parte: primero A → B, después A → B → C.

Usá palabras simples y explicá cada término técnico la primera vez, siempre con el mismo nombre. Contá qué hace el código y no una lista de funciones; nombrá `archivo:línea` solo donde le sirva mirar. Nada de exámenes, comparaciones forzadas ni paredes de texto.

Cerrá con una línea que ofrezca profundizar en lo que quedó afuera. Va todo en el chat, sin archivos aparte ni el informe del estilo.

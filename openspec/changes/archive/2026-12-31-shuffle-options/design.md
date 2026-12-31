# Diseño

## Context

El orden aleatorio de las preguntas ya sale de una semilla que se guarda en el navegador mientras se responde.

## Decisions

- **`shuffleOptions` en la pregunta, y no en cada opción.** Usa la misma semilla que las preguntas, así que el orden tampoco cambia al volver.
- **`above` en la opción,** con `none` o `all`. Dice qué es y no sólo cómo se comporta, para que el editor sepa si ya está y más adelante la cuente aparte.
- **«Ninguna de las anteriores» vale aunque se pidan al menos dos,** porque quien la marca ya lo ha dicho todo. Al revisar los límites del formulario no cuenta como una opción más.
- **Lo comprueba también el servidor.** Si llega con otra, se rechaza.

## Risks / Trade-offs

- [Opciones con un orden propio, como los meses] → es un ajuste que hay que marcar, y la guía lo avisa.

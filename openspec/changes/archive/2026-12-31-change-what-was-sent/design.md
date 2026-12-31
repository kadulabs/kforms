# Diseño

## Context

Un envío con nombre ya se puede volver a abrir. Las respuestas se comprueban siempre contra una versión concreta del formulario.

## Decisions

- **Se cambia con la versión publicada ahora,** y no con la que se respondió: es lo que hoy pregunta quien creó el formulario. Lo respondido se conserva por el
  identificador de cada pregunta. Lo que ya no vale, como una opción que se ha quitado, se vuelve a preguntar.
- **Lo anterior no se guarda** ([D26](../../../../docs/development/decisions.md)). Sólo cuándo cambió por última vez.
- **Se envía el formulario entero, y vale lo último que se envía.** Si alguien lo cambia en dos ventanas, lo que vale es lo que ha visto al enviar la última.
- **Enviar lo mismo no cambia nada.** Así, repetir un envío por un fallo de conexión no avisa dos veces.
- **Las condiciones son las de responder:** el formulario está abierto, y la persona sigue en la lista si la hay. Se miran dentro de la consulta que guarda.
- **Sólo si hay nombre.** Si el formulario pasa a ser anónimo o a no pedir la cuenta, el ajuste deja de tener efecto, como la copia por correo.
- **La fecha de envío no cambia,** ni el lugar en la tabla. La del cambio va en su propia columna, que sólo está si alguna ha cambiado.
- **El aviso dice que hay respuestas cambiadas, y no cuántas:** se cuentan cambios, y una persona puede hacer varios.

## Risks / Trade-offs

- [Alguien cambia una respuesta que ya se había atendido] → no se permite si no se marca, la guía lo dice, y llega un aviso.
- [Lo que se descargó ayer ya no coincide] → la columna **Cambiada** está también en las descargas.

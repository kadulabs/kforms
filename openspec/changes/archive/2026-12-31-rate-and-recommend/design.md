# Diseño

## Context

Cada tipo de pregunta dice en `core` qué propiedades tiene, qué respuesta admite y cómo se lee. La tabla y las descargas ya tratan aparte las que son números.

## Decisions

- **La respuesta es un número entero,** del 1 al último nivel, o del 0 al 10. Así se ordena y se descarga como cualquier otro número, sin código nuevo en el servidor.
- **Dos tipos, y no uno con más opciones.** La recomendación tiene siempre once valores y se calcula de otra forma; si se pudiera cambiar, no se podría comparar.
- **En la página son botones de opción,** pintados como estrellas o casillas. El teclado y los lectores de pantalla los conocen sin hacer nada más.
- **Las que no son obligatorias se pueden desmarcar.** Un grupo de botones de opción no lo permite por sí solo, y con una estrella es fácil pulsar sin querer.

## Risks / Trade-offs

- [Once casillas en un móvil de 320 píxeles] → ocupan todo el ancho y miden al menos 24 píxeles; lo comprueba una prueba.
- [Bajar los niveles de una pregunta publicada] → las respuestas anteriores se siguen viendo con la versión en la que se respondieron.

# Diseño

## Context

Hasta ahora cada pregunta tenía una sola respuesta, y en la tabla y en las descargas era una columna.

## Decisions

- **La respuesta de una escala es un objeto,** con la opción de cada fila, por sus identificadores. Se puede cambiar el texto de una fila sin perder lo respondido.
- **Una obligatoria pide todas las filas.** Si faltan, hay un problema y también una respuesta: así, al acabarse un tiempo máximo, no se pierden las que sí estaban.
- **Cada tipo dice en `core` cuántas columnas tiene.** Casi todos, una; la escala, una por fila, con el identificador `pregunta.fila`. El servidor no conoce ningún tipo.
- **La respuesta de ordenar es la lista entera.** Una a medias no se guarda: el orden sólo se entiende con todas.
- **Los botones son lo principal, y arrastrar lo añade.** Con el teclado, con un lector de pantalla o con poca precisión en las manos no se puede arrastrar.
- **Mientras se arrastra, la página no se reordena de verdad,** sólo a la vista. Si el elemento cambiara de sitio, el navegador lo soltaría.

## Risks / Trade-offs

- [Se quita una fila de un formulario que alguien tiene a medias] → lo que ya no está se deja fuera, y el resto sigue marcado.
- [Una lista larga en un móvil] → arrastrar no mueve la página; para eso están los botones.

# Diseño

## Context

El orden es parte de lo que dice el formulario, y no de sus ajustes: va en la definición, y se publica con ella.

## Decisions

- **Dos propiedades nuevas en la definición:** `shuffle` en un bloque y `fixed` en una pregunta. Las dos se pueden omitir, así que los formularios que ya hay valen
  igual y la versión del formato no cambia.
- **El orden sale de una semilla,** con una función de `core` que da siempre el mismo orden con la misma. Se baraja cada bloque por separado, y las preguntas fijas no se
  mueven de su sitio.
- **La semilla no se envía al servidor.** La elige el navegador y la guarda junto a lo que se ha escrito, hasta que se envía. Con tiempo máximo es el identificador
  de lo que se ha empezado, para que en otro ordenador el orden sea el mismo. Al cambiar un envío, es su número.
- **Lo guardado no cambia.** Las respuestas van por el identificador de su pregunta. No se sabe en qué orden las vio cada persona.

## Risks / Trade-offs

- [Una pregunta que dice «la anterior»] → la guía avisa de que se deje siempre en su sitio, o de no barajar ese bloque.
- [Quien mira el código de la página puede ver el orden del formulario] → da igual: no dice nada de las respuestas.

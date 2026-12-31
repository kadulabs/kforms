# Diseño

## Context

La [arquitectura](../../../../docs/development/architecture.md#la-definición-de-un-formulario) ya dice que un formulario es un documento con
identificadores estables, y que los tipos de pregunta son piezas. Aquí está lo que faltaba por elegir.

## Decisions

- **TypeBox describe el formato, también en `core`.** De una sola descripción salen los tipos de TypeScript, la comprobación y lo que necesitará
  la ruta de la API que guarde un borrador. Describir pesa 1,7 kB en el navegador. Comprobar un formulario entero, 15 kB, pero eso sólo lo hace el
  editor. Descartado: escribirlo a mano para que `core` no dependa de ninguna biblioteca, porque habría que mantener dos descripciones iguales.
- **Las respuestas se comprueban a mano**, con una función por tipo. Recibe cualquier cosa y devuelve la respuesta tal como se guarda, o qué le
  pasa. Así el navegador y el servidor guardan lo mismo: sin espacios alrededor, con los acentos escritos de una sola manera y sin caracteres que
  PostgreSQL no admite en un documento.
- **Dos niveles de comprobación.** `readForm` dice si es un formulario, y se le exige también a un borrador. `reviewForm` dice si alguien lo puede
  responder: que haya preguntas, que tengan texto y que sus límites no se contradigan. Un borrador a medias pasa la primera y no la segunda.
- **Una propiedad que no existe es un error.** Con `requiered` en lugar de `required`, la pregunta dejaría de ser obligatoria y nadie lo sabría.
- **El identificador lo puede elegir quien escribe el fichero**: minúsculas, números y guiones. El editor pondrá los suyos. Descartado: números al
  azar siempre, que hacen ilegible un formulario exportado.
- **«Otro» es una opción que pide escribir cuál**, y no una propiedad de la pregunta. Así se le puede cambiar el nombre, la descripción y el sitio,
  como a las demás.
- **Una sola clase de pregunta de texto**, con `multiline`. Cambiar de texto corto a largo no invalida lo respondido.
- **Un problema es un código con sus datos**, y no una frase. La frase sale de los mensajes de `core`. Un problema no lleva nunca lo que la persona
  ha escrito: puede acabar en un registro (RNF-05).
- **El mensaje propio de una pregunta sustituye a los de sus límites**, no al de «falta la respuesta» ni al de «esto no es una fecha», que ya dicen
  exactamente qué hacer.

## Risks / Trade-offs

- [El formato se publica y habrá que mantenerlo] → cada formulario dice con qué versión del formato está escrito. Hasta la 1.0 puede cambiar, y la
  documentación lo avisa.
- [Un texto sin límite puede ser enorme] → si la pregunta no dice otra cosa, el máximo es de 10 000 caracteres.

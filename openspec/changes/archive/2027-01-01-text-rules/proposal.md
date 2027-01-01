# Propuesta

## Why

Muchos formularios piden el correo de la universidad, un número de expediente o un código que empieza siempre igual. Ahora se admite cualquier cosa, y quien recibe la respuesta tiene que escribir a la persona para pedírselo otra vez.

## What Changes

- **Un texto puede tener que ser sólo cifras,** o empezar por algo, acabar en algo, llevarlo o no llevarlo (RF-CAM-20).
- **En un correo** se puede decir en qué acaba: `@example.org`.
- **Quien responde lee qué falta** con sus palabras, o con el mensaje propio de la pregunta. En papel se dice antes.
- **En el editor** se elige de una lista, **Qué se admite**, y se escriben los textos, uno en cada línea.

Está terminado cuando un formulario que pide un correo de la universidad no admite uno de otro sitio, y dice por qué.

**Queda fuera:** hacer lo mismo en las columnas de una tabla, y comprobar que el correo es de quien lo escribe.

**Descartado:** *escribir una expresión regular:* sólo sabe hacerlo quien programa, y el mensaje no puede salir solo.

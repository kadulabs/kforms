# Propuesta

## Why

Un formulario se puede crear en el navegador, pero no publicar: nadie puede responderlo. Falta probarlo, saber qué le falta, publicarlo y dejar de recibir
respuestas cuando toque.

## What Changes

- La vista previa enseña el borrador como lo verá quien responda, en un ordenador y en un móvil. Se puede rellenar entero, y no se envía nada (RF-DIS-25).
- Antes de publicar se dice todo lo que impide responderlo. Cada cosa lleva a su sitio en el editor, y con alguna pendiente no se publica (RF-DIS-24).
- Publicar crea una versión que no cambia nunca. Si ya había otra, se dice qué cambia. Las respuestas que ya hay se quedan como estaban (RF-DIS-28).
- Quien lo creó deja de recibir respuestas cuando quiere, y vuelve a recibirlas. Quien abre un formulario cerrado ve que lo está (RF-CUM-07).
- Un formulario publicado sólo sale en la página de inicio de la universidad si quien lo creó lo pide (RF-DIS-38).
- La definición de un formulario se descarga en un fichero. Uno nuevo puede empezar con un fichero o con una copia de otro (RF-DIS-03, RF-DIS-06).

Está terminado cuando una persona crea un formulario, lo prueba como si estuviera en un móvil, corrige lo que falta, lo publica, comparte su dirección, y otra
persona sin cuenta lo responde.

**Queda fuera:**

- Fechas para abrir y cerrar solo, y un número máximo de respuestas. No están en la primera etapa.
- Volver a una versión anterior y ver la lista de todas. Se guardan desde el principio, así que se puede añadir después.
- Decir en la vista previa de qué pregunta es cada error. Para eso está la comprobación.

**Descartado:**

- *Publicar solo, a la vez que se guarda.* Quien responde vería preguntas a medias.
- *Una vista previa en la misma página, sin marco.* El formulario cambia con el ancho de la ventana, y en una de ordenador no se vería como en un móvil.
- *Que todo lo publicado salga en la página de inicio.* Una encuesta para veinte personas quedaría a la vista de cualquiera sin que nadie lo hubiera pedido.

## Capabilities

### New Capabilities

- `publishing`: la vista previa, la comprobación, las versiones, abrir y cerrar, y qué sale en la página de inicio.

### Modified Capabilities

- `editing`: empezar con una copia o con un fichero.
- `filling`: qué se ve al abrir un formulario cerrado.
- `sending`: qué pasa si se cierra mientras alguien lo rellena.
- `my-forms`: el estado «Cerrado».
- `form-definition`: descargarla en un fichero.
- `web-access`: qué formularios salen en la página de inicio.

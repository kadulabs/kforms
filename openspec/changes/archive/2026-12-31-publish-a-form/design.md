# Diseño

## Context

Las versiones existen desde el principio: cada respuesta apunta a la que se respondió, y el borrador está aparte. `core` ya sabe revisar un formulario. Falta
unirlo en una página, y enseñar el borrador sin que se pueda enviar.

## Decisions

- **Se publica el borrador que hay en el servidor,** diciendo su revisión. Si ya no es la última, porque se ha cambiado en otra ventana, no se publica: nadie
  debe publicar algo que no ha visto. El servidor lo revisa otra vez con el mismo código de `core`.
- **Si el borrador dice lo mismo que lo publicado, no hay otra versión.** Repetir la petición no crea dos.
- **Qué cambia lo calcula `core`,** comparando dos formularios por sus identificadores. Devuelve datos, y el navegador los escribe.
- **Cerrar es una fecha en `forms`,** y no otra versión. Lo publicado es lo mismo. Publicar un formulario cerrado no lo abre.
- **De un formulario cerrado, la API pública sólo da el título, el responsable y el contacto.** Mientras está cerrado se puede publicar la versión del curso
  siguiente, y sus preguntas no se tienen que ver todavía.
- **Una respuesta que llega cuando ya está cerrado no se guarda,** aunque se empezara antes. Si ya había llegado y se repite, se contesta con su número.
- **La vista previa es la aplicación de verdad en un marco,** en `/manage/<dirección>/preview/form`. El marco tiene el ancho de un móvil, y el formulario se
  adapta como en uno. Lo que se escribe se queda en memoria, y el número del final es inventado.
- **Un marco sólo se puede poner en una página de la propia instalación:** `frame-ancestors 'self'` en lugar de `'none'`.
- **Cada problema lleva a su parte con `#` y su identificador.** El editor la elige y pone el foco en el campo que hay que corregir.
- **El fichero lo escribe y lo lee el navegador** con `core`. PostgreSQL no conserva el orden de las propiedades, así que al escribirlo se ponen siempre en el
  mismo, y dos ficheros se pueden comparar línea a línea.
- **Una copia conserva los identificadores.** Sólo tienen que ser distintos dentro de un formulario, y así las respuestas de los dos se pueden comparar.
- **Salir en la página de inicio es una columna de `forms`,** que empieza en falso. No va en la definición: es de esta instalación, y no del formulario.

## Risks / Trade-offs

- [Quien tiene el formulario abierto cuando se cierra pierde el envío] → se le dice, con el contacto, y lo escrito sigue en su navegador por si se vuelve a abrir.
- [Un formulario grande se descarga dos veces al publicar: el borrador y lo publicado] → son unas decenas de kilobytes.

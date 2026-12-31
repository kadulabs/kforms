# Diseño

## Context

Un formulario está cerrado si tiene la fecha en que alguien pulsó el botón, `forms.closed_at`. Todo lo que depende de eso lo mira en cada petición.

## Decisions

- **Dos fechas más en `forms`,** cuándo se abre y cuándo se cierra, y el mensaje. El estado no se guarda: se calcula con la hora de la base de datos en cada
  petición, también dentro de la consulta que guarda una respuesta.
- **Hay un estado más, «programado»:** publicado, sin cerrar y antes de su hora.
- **El botón manda sobre las fechas.** Abrir ahora quita la fecha de apertura si todavía no había llegado, y la de cierre si ya había pasado: si no, se pulsaría y
  no pasaría nada. Poner una fecha de apertura que no ha llegado deja un formulario cerrado a la espera de esa fecha.
- **El navegador envía la fecha con su zona horaria,** y cada persona la lee en la suya.
- **Una fecha de cierre anterior a la de apertura se rechaza,** y la página lo dice al lado, sin borrar lo escrito.
- **Las fechas y el mensaje se guardan al salir del campo,** o un segundo después de dejar de escribir. Mientras se teclea un año, el navegador da fechas del siglo I:
  por debajo del año 2000 no se envía nada.

## Risks / Trade-offs

- [Quien envía un segundo tarde pierde el plazo] → lee antes hasta cuándo puede, y lo que ha escrito se conserva en su navegador.
- [El reloj del servidor está mal] → el plazo se equivoca lo mismo que el reloj. La hora de cada respuesta ya dependía de él.

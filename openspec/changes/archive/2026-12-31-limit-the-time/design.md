# Diseño

## Context

Hasta ahora, lo que se está respondiendo sólo está en el navegador, y el servidor no sabe nada hasta que se envía.

## Decisions

- **Mientras se responde con tiempo, lo escrito se guarda en el servidor** ([D27](../../../../docs/development/decisions.md)), en una tabla propia, `attempts`. No lo
  ve nadie hasta que se envía. En los demás formularios no cambia nada.
- **Un intento es de una persona, si se sabe quién es,** y sólo tiene uno a la vez en cada formulario: puede seguir en otro ordenador. Si es anónimo o no pide la
  cuenta, lo lleva el navegador que lo empezó, con un identificador que no se adivina, y en la base de datos no pone de quién es.
- **Si es anónimo y de una respuesta por persona, se apunta que ha respondido al empezar,** y no al enviar: si no, podría empezar otra vez en otro navegador.
- **El final se calcula en cada consulta:** los minutos que había al empezar, o antes si el formulario se cierra. Cerrarlo a mano recoge lo que haya, en vez de
  perderlo. Cambiar los minutos vale para quien empieza después: a los demás se les había dicho otra cosa.
- **Las preguntas no salen del servidor hasta que se empieza.**
- **Lo envía el navegador al llegar a cero, y si no, el servidor.** Mira cada cinco segundos si hay intentos que terminaron hace más de medio minuto, que es el
  margen para que llegue lo último que se ha escrito. Si estaba parado, lo hace al arrancar.
- **Al acabarse el tiempo se guarda lo que vale,** aunque falten preguntas obligatorias. Lo que está mal escrito se queda sin responder.
- **También se envía si no se ha respondido nada.** Es una sola regla, y quien recibe las respuestas sabe que alguien empezó.
- **No se puede combinar con cambiar lo enviado:** se podría seguir respondiendo después.

## Risks / Trade-offs

- [Alguien lee las preguntas y empieza otra vez en otro navegador] → sin cuenta no se puede evitar; la guía dice que se pida la cuenta y una respuesta por persona.
- [Se guardan respuestas de quien no ha pulsado «Enviar»] → se dice antes de empezar.
- [Quien usa un lector de pantalla o necesita más tiempo] → se avisa a falta de cinco minutos y de uno, sin mover el foco. El tiempo distinto para cada persona es
  el siguiente paso, y mientras tanto la guía propone una copia del formulario.

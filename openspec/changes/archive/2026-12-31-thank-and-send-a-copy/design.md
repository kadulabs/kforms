# Diseño

## Context

Los avisos a quien gestiona un formulario ya tienen una cola en la base de datos, y no dicen nada de lo respondido. La página de después de enviar sólo conoce el
número y la hora, que van en el historial del navegador.

## Decisions

- **Los tres son ajustes,** columnas de `forms`, y no parte de la definición ([D24](../../../../docs/development/decisions.md)).
- **El mensaje al terminar y si se ofrece otra van en la contestación al enviar,** y no en el formulario: el mensaje puede decir algo que sólo es para quien ya ha
  respondido.
- **Lo respondido se queda en la memoria de la página,** y no en el historial ni en el disco. En un ordenador que usan varias personas, al salir de la página ya no
  está. Si se recarga, se imprime sólo el número.
- **La copia tiene su cola, `copies`,** con una fila por respuesta que se crea en la misma consulta que la guarda, y se borra al enviarla. Una caída del servidor de
  correo no la pierde.
- **La copia va a la dirección comprobada de la cuenta.** Si no está comprobada, no se envía ni se promete.
- **Lo que no puede ser se ve, y dice por qué:** la casilla no se puede marcar, y conserva lo que se eligió por si vuelve a poder ser.
- **La zona horaria es una opción, `TIME_ZONE`.** Sin decirla, la de la península.

## Risks / Trade-offs

- [El correo lleva lo que se ha escrito, y se queda en un buzón] → lo decide quien pregunta, está apagado al principio, y la guía dice cuándo no usarlo.
- [Quien imprime después de recargar no tiene sus respuestas] → la página sólo dice que salen cuando es verdad.

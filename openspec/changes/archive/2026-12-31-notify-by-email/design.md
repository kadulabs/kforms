# Diseño

## Context

Las respuestas ya se guardan en una transacción, y las personas que pueden ver un formulario ya están en `form_members`. Keycloak sabe enviar un enlace para
cambiar la contraseña, si se le dice con qué servidor.

## Decisions

- **Una fila por persona y formulario, en `notices`,** que existe mientras se ha elegido avisarla. Lleva cuántas respuestas han llegado desde el último correo y
  desde cuándo se puede enviar el siguiente. Si la persona deja de ver el formulario, la fila se borra con ella.
- **La respuesta suma uno en la misma transacción** en la que se guarda. Si el servidor se para justo después, el aviso sigue pendiente.
- **Un cuarto de hora entre dos correos** del mismo formulario a la misma persona. El primero sale en segundos; los que llegan mientras tanto van juntos en el
  siguiente.
- **Quien envía aparta primero la fila,** poniendo su próxima hora más tarde, y luego habla con el servidor de correo sin tener nada bloqueado. Si falla, esa
  hora ya es la del siguiente intento: un minuto, dos, cuatro, hasta un día. Con dos servidores a la vez, cada fila la aparta uno.
- **Puede llegar un correo repetido, y nunca perderse uno.** Pasa si el servidor se para entre enviarlo y apuntarlo.
- **Sólo a direcciones comprobadas,** con la misma regla que para compartir.
- **El correo es sólo texto,** sin imágenes ni nada que diga si se ha abierto. No lleva la fecha: ya la pone el programa de correo, en la hora de quien lo lee.
- **`nodemailer` habla con el servidor.** Licencia MIT-0, sin dependencias.
- **Cuatro opciones: `EMAIL_SERVER`, `EMAIL_FROM`, `EMAIL_USER` y `EMAIL_PASSWORD`.** Sin la primera no se envía nada, y la interfaz lo dice. El puerto 465 va cifrado
  desde el principio. En el 587, o con contraseña, cifrar es obligatorio. En los demás, Kadu Forms cifra si el servidor lo ofrece, y Keycloak, que no sabe hacer eso,
  no cifra.
- **`./kforms try-email <dirección>`** envía uno de prueba y dice qué ha fallado, para no descubrirlo cuando alguien se queda sin aviso.
- **De un fallo se registra el código, y no la dirección** de la persona, que suele venir en el mensaje del servidor.
- **En una instalación de prueba, Mailpit** recibe los correos de Kadu Forms y de Keycloak, y los enseña en `/mail`. Es otro contenedor, que sólo arranca ahí.
- **Recuperar la contraseña lo hace Keycloak.** El guion le da el servidor de correo y activa el enlace sólo si hay uno.

## Risks / Trade-offs

- [El servidor de correo acepta un mensaje y luego no lo entrega] → no hay forma de saberlo desde aquí. La respuesta está siempre en «Respuestas».
- [Alguien elige avisos en un formulario con mucho movimiento] → como mucho, cuatro correos por hora.
- [Con una dirección que ya no existe se sigue intentando] → una vez al día, hasta que quien creó el formulario quite a esa persona o su aviso.

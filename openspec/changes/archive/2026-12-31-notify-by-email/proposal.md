# Propuesta

## Why

Quien crea un formulario tiene que abrirlo para saber si ha llegado algo. Y quien olvida la contraseña de Kadu Forms depende de que alguien le ponga otra. Para
las dos cosas hace falta poder enviar correos.

## What Changes

- Quien creó un formulario elige a quién se avisa por correo de cada respuesta, entre las personas que pueden verla. Al principio, a nadie (RF-AVI-05).
- El correo dice cuántas respuestas han llegado y lleva a ellas. No dice nada de lo que se ha respondido (RNF-05).
- La instalación se conecta con el servidor de correo de la universidad, y tiene un comando para comprobar que funciona (RF-ADM-03, RF-ADM-01).
- Con el correo conectado, una persona puede recuperar su contraseña desde la página de entrar.
- Una instalación de prueba no envía nada: se queda con los correos, y se pueden leer en `/mail`.

Está terminado cuando alguien responde un formulario y la persona elegida recibe un correo que la lleva a las respuestas.

**Queda fuera:**

- Un correo a quien responde, con su número. No está en la primera etapa, y obliga a pedirle una dirección.
- Que cada persona quite sus propios avisos. De momento lo hace quien creó el formulario, y el correo dice quién es.
- Avisar a quien se le comparte un formulario.

**Descartado:**

- *Avisar a cualquier dirección.* El enlace del correo pide entrar, y Kadu Forms serviría para mandar correos a quien no los ha pedido.
- *Un correo por respuesta, sin límite.* Una encuesta que contestan 500 personas en una mañana llenaría el buzón, y el servidor de correo podría bloquear a la
  universidad.
- *Meter en el correo lo respondido.* Se queda en los buzones de la gente, donde ya nadie decide quién lo ve ni hasta cuándo.
- *Hablar con el servidor de correo sin una biblioteca.* El cifrado, los nombres con acentos y las cabeceras tienen demasiados casos.

## Capabilities

### New Capabilities

- `notices`: a quién se avisa de cada respuesta, qué dice el correo y qué pasa si no se puede enviar.

### Modified Capabilities

- `installation`: la conexión con el servidor de correo, y cómo comprobarla.
- `signing-in`: recuperar la contraseña.

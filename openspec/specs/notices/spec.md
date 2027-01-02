# notices Specification

## Purpose

A quién se avisa por correo de que ha llegado una respuesta, qué dice ese correo, y qué pasa si no se puede enviar.

## Requirements

### Requirement: Elegir a quién se avisa

Quien entra en un formulario debe (MUST) poder elegir si se le avisa por correo de cada respuesta. Quien lo creó debe (MUST) poder elegirlo también para las demás personas que han entrado alguna vez.
Al principio no se debe (MUST NOT) avisar a nadie.

#### Scenario: A sí mismo y a otra persona

- **GIVEN** un formulario compartido con una persona
- **WHEN** quien lo creó elige que se avise a las dos, y llega una respuesta
- **THEN** cada una recibe un correo

#### Scenario: Deja de verlas

- **GIVEN** una persona a la que se avisa
- **WHEN** quien creó el formulario deja de compartirlo con ella
- **THEN** no recibe ningún aviso más

#### Scenario: Una dirección sin comprobar

- **GIVEN** una persona cuya dirección no ha comprobado el servicio de cuentas
- **WHEN** quien creó el formulario mira la lista
- **THEN** no la puede elegir, y ve por qué

#### Scenario: Quien sólo puede ver las respuestas

- **WHEN** una persona con la que se ha compartido abre «Personas»
- **THEN** puede cambiar su aviso, y no ve los de las demás

#### Scenario: Sin servidor de correo

- **GIVEN** una instalación que no está conectada con ninguno
- **WHEN** quien creó el formulario abre «Personas»
- **THEN** no hay nada que elegir, y se dice que ahí no se envían correos

### Requirement: Qué dice el correo

El correo debe (MUST) decir el título del formulario y cuántas respuestas han llegado, llevar a ellas, y decir dónde se deja de recibir. No debe (MUST NOT) contener nada de lo que se ha respondido.

#### Scenario: Una respuesta

- **WHEN** llega una respuesta a «Préstamo de material audiovisual»
- **THEN** el asunto es «Respuesta nueva en «Préstamo de material audiovisual»»
- **AND** su enlace lleva a las respuestas, después de entrar

### Requirement: Muchas a la vez

Entre dos correos a la misma persona sobre el mismo formulario debe (MUST) pasar un cuarto de hora. Las que llegan mientras tanto deben (MUST) ir juntas en el
siguiente.

#### Scenario: Una clase entera

- **GIVEN** una persona a la que se acaba de avisar
- **WHEN** llegan treinta respuestas en cinco minutos
- **THEN** recibe un solo correo más, que dice que hay treinta

### Requirement: Si no se puede enviar

Un fallo del servidor de correo no debe (MUST NOT) afectar a quien responde. El aviso se debe (MUST) volver a intentar, también si el servidor de Kadu Forms se
para. En los registros no debe (MUST NOT) aparecer la dirección de nadie.

#### Scenario: El servidor de correo está parado

- **WHEN** alguien envía una respuesta
- **THEN** recibe su número como siempre
- **AND** cuando el servidor de correo vuelve, llega el aviso

### Requirement: Avisar de lo que cambia

A quien recibe un aviso de las respuestas de un formulario se le debe (MUST) avisar también de que alguna ha cambiado, de que se ha retirado una solicitud o de que quien envió una ha escrito, con el mismo ritmo, sin decir cuál ni qué
ponía, y con un enlace a ellas.

#### Scenario: Sólo un cambio

- **GIVEN** alguien que recibe los avisos de un formulario
- **WHEN** una persona cambia lo que envió
- **THEN** le llega un correo que dice que hay respuestas cambiadas

#### Scenario: Cambios y respuestas nuevas

- **WHEN** en el mismo cuarto de hora llegan dos respuestas y se cambia otra
- **THEN** le llega un solo correo, que dice las dos cosas

#### Scenario: Retiran una solicitud

- **GIVEN** alguien que recibe los avisos de una solicitud
- **WHEN** quien envió una la retira
- **THEN** le llega un correo que dice que se ha retirado una, y no cuál ni por qué

#### Scenario: Contestan a una pregunta

- **GIVEN** alguien que recibe los avisos de una solicitud
- **WHEN** quien la envió contesta a lo que se le preguntó
- **THEN** le llega un correo que dice que hay un mensaje, y no lo que pone

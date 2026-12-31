# Avisos

## MODIFIED Requirements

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

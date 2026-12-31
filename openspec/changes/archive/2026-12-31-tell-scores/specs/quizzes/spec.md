# Cambios

## ADDED Requirements

### Requirement: Saber dónde llegará la nota

Quien envía un cuestionario sin que se guarde quién es, y deja su correo, debe (MUST) leer a qué dirección le puede llegar un enlace para ver su nota, si le falta alguna parte por saber.

#### Scenario: Ha escrito mal su correo

- **GIVEN** un cuestionario sin cuenta, con una pregunta que corrige una persona
- **WHEN** alguien escribe su dirección con una errata y lo envía
- **THEN** lee la dirección que ha escrito, y se da cuenta antes de irse

## MODIFIED Requirements

### Requirement: Cuándo se ve la nota

Quien edita un cuestionario debe (MUST) poder elegir si quien responde ve su nota al enviar o cuando se publique. Lo que corrige una persona, puntos y comentarios, no se debe (MUST NOT) mandar a quien respondió hasta que se publique su nota. Si alguien no va a poder leerla, quien edita debe (MUST) leer por qué, en los ajustes y antes de publicar el formulario.

#### Scenario: Un examen con dos turnos

- **GIVEN** un cuestionario en el que la nota se ve cuando se publique
- **WHEN** alguien del primer turno lo envía
- **THEN** lee que su nota se publicará más adelante, y en lo que recibe su navegador no está si ha acertado

#### Scenario: Sin cuenta

- **WHEN** quien edita elige que la nota se vea más adelante, y el formulario no pide la cuenta ni ningún correo
- **THEN** lee que nadie podrá leerla, y qué puede hacer

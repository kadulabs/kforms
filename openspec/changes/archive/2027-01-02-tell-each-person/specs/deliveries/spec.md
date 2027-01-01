# Cambios

## ADDED Requirements

### Requirement: Avisar por correo

Al guardar una hoja, quien la sube debe (MUST) poder avisar por correo a cada persona nueva, con un enlace a lo suyo. Quien no ha entrado nunca lo debe (MUST) poder leer sin cuenta. El correo no debe (MUST NOT) decir qué hay. De lo que sólo cambia no se avisa.

#### Scenario: Alguien de fuera

- **GIVEN** una persona sin cuenta en la universidad
- **WHEN** se añade lo suyo y se avisa
- **THEN** recibe un correo con un enlace que lo abre, sin entrar con ninguna cuenta

#### Scenario: Con cuenta

- **GIVEN** una persona que ya ha entrado con ese correo
- **WHEN** se le avisa
- **THEN** el enlace le lleva a lo suyo en «Mis envíos»

#### Scenario: Sin avisar

- **WHEN** se quita la marca y se guarda
- **THEN** no sale ningún correo, y cada persona lo encuentra en la dirección del formulario

### Requirement: Un máximo de avisos al día

Cada persona no debe (MUST NOT) poder avisar a más gente en un día de la que dice la instalación, contando a quien ha invitado a responder. Si no caben todas, no se avisa a ninguna, y la página debe (MUST) decir a cuántas se puede.

#### Scenario: No caben

- **GIVEN** alguien que hoy sólo puede escribir a cuarenta personas más
- **WHEN** elige una hoja con doscientas nuevas
- **THEN** lee que sólo puede avisar a cuarenta, y puede añadirlas sin avisar

#### Scenario: Sin servidor de correo

- **GIVEN** una instalación que no puede enviar correos
- **WHEN** se elige una hoja
- **THEN** no se ofrece avisar, y pone que hay que enviarles la dirección

### Requirement: A quién no se ha podido avisar

Quien ve las respuestas debe (MUST) saber a quién no se ha podido avisar y por qué, sin tener que abrirlas una a una. En la de cada persona debe (MUST) leer cuándo se le avisó.

#### Scenario: Una dirección mal escrita

- **GIVEN** una hoja con un correo que no existe
- **WHEN** su servidor lo rechaza
- **THEN** encima de la tabla pone cuál es y que esa dirección no existe

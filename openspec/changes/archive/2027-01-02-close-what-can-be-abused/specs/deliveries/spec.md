# Cambios

## MODIFIED Requirements

### Requirement: Un máximo de avisos al día

Cada persona no debe (MUST NOT) poder avisar a más gente en un día de la que dice la instalación, contando a quien ha invitado a responder y cada vez que lo pide. Si no caben todas, no se avisa a ninguna, y la página debe (MUST) decir a cuántas se puede.

#### Scenario: No caben

- **GIVEN** alguien que hoy sólo puede escribir a cuarenta personas más
- **WHEN** elige una hoja con doscientas nuevas
- **THEN** lee que sólo puede avisar a cuarenta, y puede añadirlas sin avisar

#### Scenario: Cambia el correo de una

- **GIVEN** alguien que hoy ya no puede escribir a nadie más
- **WHEN** cambia el correo de una que ya estaba, para avisar a otra persona
- **THEN** no se cambia, y lee por qué

#### Scenario: Sin servidor de correo

- **GIVEN** una instalación que no puede enviar correos
- **WHEN** se elige una hoja
- **THEN** no se ofrece avisar, y pone que hay que enviarles la dirección

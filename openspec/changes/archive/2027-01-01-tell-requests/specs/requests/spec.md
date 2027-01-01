# Cambios

## ADDED Requirements

### Requirement: Avisar de que hay novedades

Al aceptar, denegar o volver a revisar una solicitud se debe (MUST) poder avisar por correo a quien la envió: al de su cuenta, si está comprobado, o al que escribió. El correo no debe (MUST NOT) decir qué se ha decidido, ni por qué, ni quién lo ha hecho. Si se contesta, debe (MUST) llegar al contacto del formulario.

#### Scenario: Se deniega una reserva

- **GIVEN** una solicitud de alguien que escribió su correo
- **WHEN** quien la revisa la deniega y deja marcado «Avisar por correo»
- **THEN** le llega un correo que dice que hay novedades, con un enlace para leerlas, y queda apuntado que se avisó

#### Scenario: Se ha resuelto hablando

- **GIVEN** una solicitud que se acepta con la persona delante
- **WHEN** quien la revisa desmarca «Avisar por correo»
- **THEN** no le llega ninguno

#### Scenario: Cambia antes de que salga el correo

- **GIVEN** una solicitud que se acaba de denegar por error
- **WHEN** se vuelve a revisar y se acepta antes de que salga el primer correo
- **THEN** le llega uno solo

#### Scenario: No hay a dónde escribir

- **GIVEN** una solicitud enviada sin cuenta y sin escribir ningún correo
- **WHEN** quien la revisa la acepta
- **THEN** no se le ofrece avisar, y lee que quien la envió lo verá con su enlace

# Cambios

## MODIFIED Requirements

### Requirement: Avisar de que hay novedades

Al aceptar, denegar o volver a revisar una solicitud se debe (MUST) poder avisar por correo a quien la envió: al de su cuenta, si está comprobado, o al que escribió. El correo no debe (MUST NOT) decir qué se ha decidido, ni por qué, ni quién lo ha hecho. Si se contesta, debe (MUST) llegar al contacto del formulario o, si ya se han escrito y hay un buzón, a su solicitud.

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

### Requirement: Lo que falta en todos los formularios

Quien puede ver las respuestas de alguna solicitud debe (MUST) tener en una página las que faltan por revisar o por contestar en todas, primero las que llevan más tiempo esperando. De cada una debe (MUST) leer de qué formulario es, quién la envió si se sabe, cuándo llegó, en qué está y quién se ocupa. Debe (MUST) poder ver sólo las de un formulario. No deben (MUST NOT) salir las de un formulario cuyas respuestas no puede ver.

#### Scenario: Atiende tres formularios

- **GIVEN** tres solicitudes sin revisar, de tres formularios distintos
- **WHEN** alguien que los atiende abre «Por revisar»
- **THEN** están las tres, y la primera es la que llegó antes

#### Scenario: Esperan a que se corrijan

- **GIVEN** una solicitud que alguien tiene que corregir, con cinco días por delante
- **WHEN** quien se lo pidió abre «Por revisar»
- **THEN** no está en la lista, y debajo lee que hay una más que espera
- **AND** vuelve a estar cuando la corrige o se acaba el plazo

#### Scenario: Acaba con las de un formulario

- **GIVEN** que ha resuelto la última de un formulario y queda una en otro
- **WHEN** mira qué puede hacer
- **THEN** hay un botón que lleva a las de los demás formularios

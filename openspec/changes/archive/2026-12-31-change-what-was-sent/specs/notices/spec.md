# notices

## ADDED Requirements

### Requirement: Avisar de lo que cambia

A quien recibe un aviso de las respuestas de un formulario se le debe (MUST) avisar también de que alguna ha cambiado, con el mismo ritmo, sin decir cuál ni qué
ponía, y con un enlace a la tabla que empieza por las que han cambiado.

#### Scenario: Sólo un cambio

- **GIVEN** alguien que recibe los avisos de un formulario
- **WHEN** una persona cambia lo que envió
- **THEN** le llega un correo que dice que hay respuestas cambiadas

#### Scenario: Cambios y respuestas nuevas

- **WHEN** en el mismo cuarto de hora llegan dos respuestas y se cambia otra
- **THEN** le llega un solo correo, que dice las dos cosas

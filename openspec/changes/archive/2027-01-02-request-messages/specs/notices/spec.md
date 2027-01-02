# Cambios

## MODIFIED Requirements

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

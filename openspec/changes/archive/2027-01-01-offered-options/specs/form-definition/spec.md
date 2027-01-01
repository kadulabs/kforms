# Cambios

## ADDED Requirements

### Requirement: Opciones que dependen de otra respuesta

Una pregunta de una o de varias opciones debe (MUST) poder ofrecer cada opción sólo con algunas respuestas a otra pregunta de antes. La que no dice con cuáles se debe (MUST) ofrecer siempre. Una que no se ofrece no se debe (MUST NOT) admitir como respuesta. No se debe (MUST NOT) poder publicar una que no se ofrece nunca.

#### Scenario: Un edificio de otro campus

- **GIVEN** una pregunta de edificio que depende del campus, con el aulario sólo en el campus sur
- **WHEN** llega una respuesta con el campus norte y el aulario
- **THEN** no se admite

#### Scenario: Se borra la única respuesta con la que se ofrecía

- **GIVEN** un edificio que sólo se ofrece con el campus este
- **WHEN** alguien borra el campus este de la otra pregunta
- **THEN** no se puede publicar, y se dice que una de las opciones no se puede elegir con ninguna respuesta

### Requirement: Una pregunta sin opciones que ofrecer

Si con lo respondido no queda ninguna opción, la pregunta no debe (MUST NOT) aparecer, aunque sea obligatoria. Si quedan menos de las que hay que marcar, debe (MUST) bastar con las que hay.

#### Scenario: Un campus sin edificios

- **GIVEN** una pregunta de edificio, obligatoria, y un campus con el que no se ofrece ninguno
- **WHEN** alguien elige ese campus
- **THEN** no se le pregunta el edificio, y puede enviar

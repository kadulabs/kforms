# Cambios

## ADDED Requirements

### Requirement: Cambiar la ayuda desde las dudas

Quien edita el formulario debe (MUST) poder cambiar en «Dudas» la ayuda de aquello de lo que se pregunta, en todos los idiomas del formulario, con la que hay a la vista. Una respuesta se debe (MUST) poder añadir a la ayuda. La duda no se debe (MUST NOT) copiar: lleva cosas de quien pregunta.

#### Scenario: La respuesta, a la ayuda

- **GIVEN** una duda sobre una pregunta que ya tiene ayuda
- **WHEN** quien edita responde con «Añadirla también a la ayuda» marcado
- **THEN** la respuesta se envía y queda al final de la ayuda, sin publicar, para terminar de escribirla

#### Scenario: Deshacer

- **GIVEN** una ayuda que se acaba de publicar
- **WHEN** quien la ha publicado pulsa «Deshacer»
- **THEN** quien abre el formulario lee la de antes

#### Scenario: Quien sólo ve las respuestas

- **GIVEN** alguien que ve las respuestas y no edita el formulario
- **WHEN** abre «Dudas»
- **THEN** puede responderlas y no puede cambiar la ayuda

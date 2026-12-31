# Cambios

## ADDED Requirements

### Requirement: Un cuestionario a medias

Un cuestionario no debe (MUST NOT) poder publicarse si ninguna pregunta tiene puntos, o si nadie puede dar la respuesta correcta de una. La página de publicar debe (MUST) decir, sin impedirlo, a qué preguntas les falta la correcta, cuáles la tienen y no tienen puntos, y cuáles corregirá una persona.

#### Scenario: Ninguna pregunta tiene puntos

- **WHEN** alguien va a publicar un cuestionario recién convertido
- **THEN** no puede, y la lista de lo que hay que corregir lleva a «Cuestionario»

#### Scenario: La correcta no se puede dar

- **GIVEN** una pregunta de número con un máximo de 10
- **WHEN** su respuesta correcta es 12
- **THEN** no se puede publicar, y se dice en qué pregunta está el problema

#### Scenario: Falta la correcta de una

- **GIVEN** un cuestionario con una pregunta de una opción sin ninguna marcada como correcta
- **WHEN** alguien va a publicarlo
- **THEN** lee que esa pregunta la corregirá una persona, y puede publicar igual

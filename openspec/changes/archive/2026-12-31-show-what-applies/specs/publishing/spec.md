# publishing

## ADDED Requirements

### Requirement: Condiciones y saltos sin sentido

No se debe (MUST NOT) poder publicar un formulario con una condición o un salto que no se puede cumplir, y se debe (MUST) decir cuál es y llevar a él.

#### Scenario: Mueve la pregunta de la que depende otra

- **GIVEN** una pregunta que depende de la anterior
- **WHEN** alguien las cambia de orden y va a publicar
- **THEN** lee que depende de una pregunta que está después, y no puede publicar

# Cambios

## ADDED Requirements

### Requirement: Repasar un cuestionario en clase

Al presentar un cuestionario, los resultados deben (MUST) empezar ocultos. La respuesta correcta sólo se debe (MUST) ver cuando la pide quien presenta, y se debe (MUST) esconder al pasar a otra
pregunta. Nada de lo que se proyecta antes debe (MUST NOT) decir cuál es, y no se deben (MUST NOT) proyectar las notas.

#### Scenario: La sala lo piensa antes

- **GIVEN** un cuestionario con treinta respuestas
- **WHEN** se llega a una pregunta
- **THEN** se ven sus opciones, sin los resultados y sin la correcta

#### Scenario: Enseña la correcta

- **GIVEN** una pregunta proyectada, con los resultados o sin ellos
- **WHEN** quien presenta pulsa C
- **THEN** la correcta está señalada
- **AND** al pasar a la siguiente pregunta no se ve la suya

#### Scenario: Una pregunta de ordenar

- **WHEN** se llega a ella con los resultados ocultos
- **THEN** las opciones no están en el orden correcto

#### Scenario: Una pregunta que corrige una persona

- **WHEN** se llega a ella
- **THEN** no hay ningún botón para enseñar la correcta

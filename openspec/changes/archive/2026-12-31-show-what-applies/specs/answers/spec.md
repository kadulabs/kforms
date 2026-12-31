# answers

## ADDED Requirements

### Requirement: Sólo cuenta lo que aparece

Lo que no aparece con las respuestas de una persona no se debe (MUST NOT) comprobar ni guardar, aunque sea obligatorio o llegue en la petición.

#### Scenario: Una obligatoria que no aparece

- **GIVEN** una pregunta obligatoria que sólo aparece si se ha marcado «Sí»
- **WHEN** alguien marca «No» y envía
- **THEN** se admite sin ella

#### Scenario: Cambia de idea después de escribir

- **GIVEN** alguien que ha escrito algo en una pregunta que ya no le aparece
- **WHEN** envía
- **THEN** eso no se guarda

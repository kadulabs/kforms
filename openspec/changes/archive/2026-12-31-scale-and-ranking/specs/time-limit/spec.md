# time-limit

## ADDED Requirements

### Requirement: Una escala a medias no se pierde

Si el tiempo se acaba con una escala obligatoria a medias, se deben (MUST) enviar las filas que estaban respondidas.

#### Scenario: Le faltaba una fila

- **GIVEN** una escala obligatoria con tres de sus cuatro filas respondidas
- **WHEN** se acaba el tiempo
- **THEN** quien recibe la respuesta ve esas tres, y la cuarta sin responder

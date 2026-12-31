# form-definition

## ADDED Requirements

### Requirement: Preguntas en orden aleatorio

La definición debe (MUST) poder decir que las preguntas de un bloque salen en orden aleatorio, y cuáles de ellas se quedan siempre en su sitio.

#### Scenario: Un formulario de antes

- **GIVEN** una definición que no dice nada del orden
- **WHEN** se carga
- **THEN** sus preguntas salen en el orden en que están escritas

#### Scenario: Con una fija

- **GIVEN** un bloque de cinco preguntas en orden aleatorio, con la primera fija
- **WHEN** se ordena para cualquier persona
- **THEN** la primera sigue siendo la primera
- **AND** ninguna pregunta sale de su bloque

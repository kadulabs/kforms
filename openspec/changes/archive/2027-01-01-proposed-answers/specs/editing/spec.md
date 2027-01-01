# Cambios

## ADDED Requirements

### Requirement: Dejar que se cambie lo calculado

Junto a la fórmula se debe (MUST) poder elegir si quien responde cambia el resultado. Si se elige, la pregunta se debe (MUST) poder hacer obligatoria, y sobre ella se debe (MUST) leer que se puede cambiar.

#### Scenario: Elegirlo

- **GIVEN** un importe que se calcula con las noches
- **WHEN** alguien marca «Se puede cambiar»
- **THEN** sobre la pregunta lee «Se calcula con ¿Cuántas noches?, y se puede cambiar»

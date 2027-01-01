# Cambios

## ADDED Requirements

### Requirement: Elegir cuándo es obligatoria

En las propiedades de una pregunta se debe (MUST) poder elegir con qué respuestas es obligatoria. En la página se debe (MUST) leer esa condición, y desde la otra pregunta se debe (MUST) poder ir a las que dependen de ella.

#### Scenario: Se marca como obligatoria siempre

- **GIVEN** una pregunta que es obligatoria con una condición
- **WHEN** alguien marca «Obligatoria», y después lo desmarca
- **THEN** la condición sigue como estaba

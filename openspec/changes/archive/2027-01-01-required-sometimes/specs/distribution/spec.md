# Cambios

## ADDED Requirements

### Requirement: En papel, cuándo es obligatoria

La hoja debe (MUST) decir con qué respuestas es obligatoria cada pregunta que no lo es siempre, con el número de la otra.

#### Scenario: Un teléfono en la hoja

- **GIVEN** un teléfono que es obligatorio si el correo, que es la pregunta 2, está en blanco
- **WHEN** alguien imprime el formulario
- **THEN** junto al teléfono lee «Es obligatoria si has dejado en blanco la 2.»

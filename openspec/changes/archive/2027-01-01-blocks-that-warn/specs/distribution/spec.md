# Cambios

## ADDED Requirements

### Requirement: Un aviso en papel

La hoja debe (MUST) decir de cada aviso lo que es, y para quién. Si no tiene preguntas, debe (MUST) pedir que se lea, y no que se responda.

#### Scenario: Un aviso en la hoja

- **GIVEN** un aviso sin preguntas que aparece si el viaje cuesta 1.000 € o más, que es la pregunta 2
- **WHEN** alguien imprime el formulario
- **THEN** lee «Lee esto sólo si en la 2 has puesto 1.000 € o más.»

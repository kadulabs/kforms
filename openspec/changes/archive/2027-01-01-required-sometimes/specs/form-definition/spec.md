# Cambios

## ADDED Requirements

### Requirement: Obligatoria sólo con algunas respuestas

Una pregunta debe (MUST) poder ser obligatoria sólo cuando se cumple una condición sobre las preguntas de antes. Cuando no se cumple, o no se puede saber, se debe (MUST) poder dejar en blanco. Si es obligatoria siempre, la condición no cuenta.

#### Scenario: Un correo o un teléfono

- **GIVEN** un teléfono que es obligatorio si el correo está sin responder
- **WHEN** alguien envía el formulario sin ninguno de los dos
- **THEN** no se admite, y lee que le falta el teléfono

#### Scenario: Con el correo basta

- **GIVEN** un teléfono que es obligatorio si el correo está sin responder
- **WHEN** alguien escribe su correo y deja en blanco el teléfono
- **THEN** se envía

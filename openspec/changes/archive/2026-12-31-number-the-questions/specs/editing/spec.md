# editing

## ADDED Requirements

### Requirement: Elegir si hay números y si se ven los pasos

En los datos del formulario se debe (MUST) poder elegir si las preguntas van numeradas y si los pasos se ocultan. Los números se deben (MUST) ver también en el editor.

#### Scenario: Mueve una pregunta

- **GIVEN** un formulario numerado
- **WHEN** alguien sube la segunda pregunta
- **THEN** pasa a ser la 1, y la que estaba delante, la 2

#### Scenario: Una sola página

- **WHEN** el formulario tiene una sola página
- **THEN** no se pueden ocultar los pasos, y se dice que no hay

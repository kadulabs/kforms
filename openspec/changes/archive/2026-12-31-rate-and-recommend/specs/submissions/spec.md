# submissions

## ADDED Requirements

### Requirement: Las valoraciones, como números

Las valoraciones y las recomendaciones se deben (MUST) poder ordenar y descargar como números. Al abrir una respuesta se debe (MUST) ver también qué significa cada extremo.

#### Scenario: Hace la media en una hoja de cálculo

- **WHEN** alguien descarga las respuestas y abre el fichero con una hoja de cálculo
- **THEN** en la columna de la valoración hay números, y puede hacer la media

#### Scenario: Abre una respuesta

- **GIVEN** una valoración de cinco niveles en la que el 5 es «Muy buena»
- **WHEN** abre una respuesta en la que se marcó el 4
- **THEN** ve «4 de 5», y que 5 es «Muy buena»

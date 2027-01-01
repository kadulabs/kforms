# Cambios

## ADDED Requirements

### Requirement: Cerrar una lista larga

En una pregunta con opciones, de las que se eligen una o varias, se debe (MUST) poder decidir si se ven todas o al desplegar. Con más de doce a la vista, el editor debe (MUST) decir que al desplegar se pueden buscar.

#### Scenario: Pegar ochenta asignaturas

- **GIVEN** una pregunta de varias opciones
- **WHEN** alguien pega una lista de ochenta
- **THEN** lee que son muchas, y que al desplegar se pueden buscar

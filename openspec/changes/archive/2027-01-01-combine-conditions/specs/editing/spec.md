# Cambios

## MODIFIED Requirements

### Requirement: Decir cuándo aparece algo

De cada pregunta, bloque y página se debe (MUST) poder elegir de qué preguntas anteriores depende y cuándo aparece, sin escribir una fórmula. En la página del editor se debe (MUST) ver todo, con su condición entera encima.

#### Scenario: Sólo si alguien se queda a comer

- **GIVEN** una pregunta de sí o no
- **WHEN** alguien elige la siguiente, marca «Aparece sólo si…» y marca «Sí»
- **THEN** la ve en la página con esa condición encima

#### Scenario: No hay de qué depender

- **WHEN** antes no hay ninguna pregunta
- **THEN** la casilla no se puede marcar, y se dice por qué

#### Scenario: Borra la opción de la que dependía

- **GIVEN** una pregunta que aparece con dos opciones
- **WHEN** alguien borra una de ellas
- **THEN** la pregunta aparece sólo con la otra

#### Scenario: Dos condiciones

- **GIVEN** una pregunta que aparece si el viaje cuesta 300 € o más
- **WHEN** alguien añade otra condición, que se vaya en avión
- **THEN** encima de la pregunta se leen las dos, unidas por «y»

## ADDED Requirements

### Requirement: Qué depende de una pregunta

En las propiedades de una pregunta se debe (MUST) leer qué aparece según lo que se responda en ella, y poder ir a ello.

#### Scenario: Desde una cantidad

- **GIVEN** una pregunta que depende de «¿Cuánto cuesta?»
- **WHEN** alguien elige «¿Cuánto cuesta?»
- **THEN** lee cuál depende de ella, y al pulsarla va a sus propiedades

# Cambios

## ADDED Requirements

### Requirement: Elegir qué opciones se ofrecen con cada respuesta

En las propiedades de una pregunta de opciones se debe (MUST) poder elegir de qué otra dependen, y marcar las que se ofrecen con cada una de sus respuestas. Se debe (MUST) decir cuáles se ofrecen siempre. Desde la otra pregunta se debe (MUST) poder ir a las que dependen de ella.

#### Scenario: Los edificios de cada campus

- **GIVEN** una pregunta con dos campus y otra con cuatro edificios
- **WHEN** alguien marca «No siempre las mismas» en la segunda, y los edificios de cada campus
- **THEN** junto a cada campus lee cuántas opciones se ofrecen con él, y sobre la pregunta, «Opciones según ¿En qué campus?»

#### Scenario: La pregunta de la que depende se copia con ella

- **GIVEN** una página con la pregunta del campus y la del edificio
- **WHEN** alguien duplica la página
- **THEN** en la copia, el edificio depende del campus de la copia

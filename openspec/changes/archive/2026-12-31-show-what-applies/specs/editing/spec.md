# editing

## ADDED Requirements

### Requirement: Decir cuándo aparece algo

De cada pregunta, bloque y página se debe (MUST) poder elegir de qué pregunta anterior depende y con cuáles de sus respuestas aparece. En la página del editor se debe (MUST) ver todo, con su
condición encima.

#### Scenario: Sólo si alguien se queda a comer

- **GIVEN** una pregunta de sí o no
- **WHEN** alguien elige la siguiente, marca «Aparece sólo si…» y marca «Sí»
- **THEN** la ve en la página con esa condición encima

#### Scenario: No hay de qué depender

- **WHEN** antes no hay ninguna pregunta con unas respuestas contadas
- **THEN** la casilla no se puede marcar, y se dice por qué

#### Scenario: Borra la opción de la que dependía

- **GIVEN** una pregunta que aparece con dos opciones
- **WHEN** alguien borra una de ellas
- **THEN** la pregunta aparece sólo con la otra

### Requirement: Decir a dónde se va

De cada página se debe (MUST) poder elegir a dónde se va al acabarla, y de una de sus preguntas, a dónde se va con cada respuesta. Sólo se deben (MUST) ofrecer las páginas de después y terminar.

#### Scenario: Ya lo decide otra

- **GIVEN** una página con una pregunta que decide a dónde se va
- **WHEN** alguien elige otra pregunta de esa página
- **THEN** no puede poner saltos en ella, y se dice cuál lo decide

# answers

## ADDED Requirements

### Requirement: Una opción en cada fila

La respuesta a una escala debe (MUST) tener una de sus opciones en cada fila respondida. Si la pregunta es obligatoria, deben (MUST) estar respondidas todas las filas.

#### Scenario: Falta una fila

- **GIVEN** una escala obligatoria de cuatro filas
- **WHEN** alguien responde tres
- **THEN** no puede seguir, y se dice cuál falta

#### Scenario: No es obligatoria

- **GIVEN** una escala que no es obligatoria
- **WHEN** alguien responde sólo una fila
- **THEN** la respuesta vale

### Requirement: Un orden es de todas las opciones

La respuesta a una pregunta de ordenar debe (MUST) tener todas sus opciones, cada una una vez.

#### Scenario: Llega sin una

- **WHEN** un programa envía un orden al que le falta una opción
- **THEN** la respuesta se rechaza, y se dice qué pregunta es

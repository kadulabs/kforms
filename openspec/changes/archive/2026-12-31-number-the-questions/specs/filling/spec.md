# filling

## ADDED Requirements

### Requirement: Preguntas numeradas

Si el formulario lo pide, cada pregunta debe (MUST) llevar delante su número, también en los errores y al revisar. Los números deben (MUST) ir seguidos de una página a otra, en el orden en que las ve
cada persona.

#### Scenario: Se deja una sin responder

- **GIVEN** un formulario numerado
- **WHEN** alguien se deja la segunda pregunta, que es obligatoria
- **THEN** en la lista de lo que falta por corregir lee su número

#### Scenario: En la segunda página

- **GIVEN** una primera página con dos preguntas
- **WHEN** alguien pasa a la segunda
- **THEN** su primera pregunta es la 3

### Requirement: Sin la lista de pasos

Si el formulario lo pide, quien responde no debe (MUST NOT) ver qué páginas hay, y debe (MUST) leer cuántas preguntas son.

#### Scenario: Va a la página siguiente

- **GIVEN** un formulario de tres páginas con los pasos ocultos
- **WHEN** alguien termina la primera
- **THEN** pasa a la segunda con el mismo botón, y no sabe cuántas quedan

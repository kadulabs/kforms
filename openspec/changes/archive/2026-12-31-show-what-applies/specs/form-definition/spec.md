# form-definition

## ADDED Requirements

### Requirement: Condiciones y saltos

La definición debe (MUST) poder decir con qué respuestas de una pregunta anterior aparece otra pregunta, un bloque o una página; y a qué página posterior se va al acabar una página, siempre o según una
respuesta.

#### Scenario: Una condición a medias

- **GIVEN** una pregunta que depende de otra que está después
- **WHEN** se guarda el borrador
- **THEN** se guarda, y al revisarlo se dice qué le pasa y dónde

#### Scenario: Una página a la que no se llega

- **GIVEN** un formulario en el que todos los saltos pasan por encima de una página
- **WHEN** se revisa
- **THEN** se dice que nadie puede llegar a ella

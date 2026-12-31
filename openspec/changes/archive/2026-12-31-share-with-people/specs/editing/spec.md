# Editar

## MODIFIED Requirements

### Requirement: Cambiar un formulario por partes

Quien puede editar un formulario debe (MUST) poder añadir, cambiar, duplicar, mover y eliminar sus páginas, sus bloques y sus preguntas. Con quien sólo se comparten las
respuestas no debe (MUST NOT) poder ver el borrador ni cambiarlo.

#### Scenario: Una pregunta después de otra

- **WHEN** alguien añade una pregunta de número después de la primera
- **THEN** queda en segundo lugar, elegida y lista para escribir su texto

#### Scenario: A otro bloque

- **WHEN** alguien pasa una pregunta a un bloque de otra página
- **THEN** queda al final de ese bloque, y el editor enseña su página

#### Scenario: Siempre hay una página

- **GIVEN** un formulario con una sola página
- **THEN** esa página no se puede eliminar

#### Scenario: Alguien con quien se ha compartido

- **WHEN** una persona que sólo puede ver las respuestas abre la dirección del editor
- **THEN** se le dice que no puede verlo

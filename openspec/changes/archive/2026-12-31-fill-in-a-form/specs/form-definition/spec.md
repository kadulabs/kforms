## ADDED Requirements

### Requirement: Un resumen para las listas

Un formulario debe (MUST) poder tener un resumen de una línea, que es lo que se lee junto a su título en las listas. Si no lo tiene, sólo se ve el
título.

#### Scenario: Con resumen

- **GIVEN** un formulario con el resumen «Cámaras, sonido y proyección para una actividad.»
- **WHEN** alguien mira la lista de formularios
- **THEN** lo lee junto al título

### Requirement: La dirección de un formulario

La dirección de un formulario debe (MUST) llevar sólo minúsculas, números y guiones, y no debe (MUST NOT) ser una de las que usa la
aplicación.

#### Scenario: Una dirección reservada

- **WHEN** un formulario pide la dirección `api`
- **THEN** no se acepta

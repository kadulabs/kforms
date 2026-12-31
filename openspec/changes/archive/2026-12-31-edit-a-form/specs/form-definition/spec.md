# form-definition

## MODIFIED Requirements

### Requirement: La dirección de un formulario

La dirección de un formulario debe (MUST) llevar sólo minúsculas, números y guiones. No debe (MUST NOT) ser una de las que usa la aplicación, ni una que
tenga o haya tenido otro formulario. La primera se debe (MUST) proponer a partir del título.

#### Scenario: Una dirección reservada

- **WHEN** un formulario pide la dirección `api`
- **THEN** no se acepta

#### Scenario: A partir del título

- **WHEN** se crea un formulario con el título «Petición de aulas (2.º curso)»
- **THEN** su dirección es `peticion-de-aulas-2-o-curso`

#### Scenario: El mismo título

- **GIVEN** un formulario con la dirección `encuesta`
- **WHEN** se crea otro con el título «Encuesta»
- **THEN** su dirección es `encuesta-2`

## ADDED Requirements

### Requirement: La ficha

Un formulario debe (MUST) poder decir quién es responsable de él, a quién va dirigido y cómo se contacta. Cada cosa se puede dejar en blanco.

#### Scenario: Con contacto

- **GIVEN** un formulario con el contacto `aulas@example.org`
- **WHEN** se exporta y se vuelve a leer
- **THEN** sigue teniendo ese contacto

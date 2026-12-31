# Cambios

## ADDED Requirements

### Requirement: Tapar las notas

En la tabla de un cuestionario se debe (MUST) poder tapar las notas. Tapadas, no se debe (MUST NOT) leer la nota de nadie, ni qué respuestas están acertadas, ni ordenar por nota. El navegador debe (MUST) recordarlo hasta que se destapen.

#### Scenario: Alguien mira la pantalla

- **GIVEN** la tabla de un cuestionario con las notas a la vista
- **WHEN** se pulsa «Tapar las notas»
- **THEN** en lugar de cada nota hay tres puntos, y se sigue leyendo a quién le falta algo por corregir

#### Scenario: Una dirección que ordena por nota

- **GIVEN** las notas tapadas
- **WHEN** se abre una dirección guardada que ordenaba la tabla por nota
- **THEN** la tabla sale ordenada por fecha

### Requirement: Taparlas al presentar

Al presentar un cuestionario, las notas de su tabla se deben (MUST) tapar solas en ese navegador, también en las pestañas que ya estaban abiertas.

#### Scenario: Se deja de presentar

- **GIVEN** un cuestionario que se está presentando en la pared
- **WHEN** quien lo presenta sale y abre la tabla
- **THEN** las notas están tapadas, y las ve si pulsa «Ver las notas»

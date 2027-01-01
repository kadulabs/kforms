# Cambios

## ADDED Requirements

### Requirement: Leer cómo se llama el estado de una solicitud

Quien envió una solicitud cuyo formulario tiene estados propios debe (MUST) leer el nombre de aquel en el que está y lo que significa, en el idioma en que respondió si están traducidos. Si no dice qué significa, no debe (MUST NOT) leer lo que significa el de siempre.

#### Scenario: La envió en inglés

- **GIVEN** un estado «Concedida en parte», traducido al inglés como «Partly granted»
- **WHEN** quien envió la suya en inglés la abre en «Mis envíos»
- **THEN** lee «Partly granted»

# Cambios

## ADDED Requirements

### Requirement: Leer lo que añade quien la recibió

Quien envió algo debe (MUST) leer, en «Mis envíos» o con su enlace, lo que la unidad ha respondido en las preguntas que son para esa persona, en el idioma en que respondió si están traducidas. De las demás no debe (MUST NOT) recibir nada, ni saber que existen.

#### Scenario: Cuánto le conceden

- **GIVEN** una ayuda en la que la unidad ha puesto el importe, que es para quien la pidió, y un informe, que no lo es
- **WHEN** quien la pidió la abre en «Mis envíos»
- **THEN** lee el importe, y nada dice que haya un informe

#### Scenario: Todavía no hay nada

- **GIVEN** una ayuda en la que la unidad no ha rellenado nada
- **WHEN** quien la pidió la abre
- **THEN** la lee como siempre, sin ningún hueco

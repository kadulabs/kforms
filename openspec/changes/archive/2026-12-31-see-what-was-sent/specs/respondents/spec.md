# respondents

## ADDED Requirements

### Requirement: Volver a lo que ya se respondió

A quien ya ha respondido un formulario de una respuesta por persona se le debe (MUST) decir cuándo lo hizo y llevar a su envío, si no fue anónimo.

#### Scenario: Ya respondió con su nombre

- **GIVEN** alguien que respondió con su nombre
- **WHEN** vuelve a la dirección del formulario
- **THEN** lee cuándo respondió, y puede ver su respuesta

#### Scenario: Ya respondió de forma anónima

- **GIVEN** alguien que respondió de forma anónima
- **WHEN** vuelve a la dirección del formulario
- **THEN** lee que ya ha respondido, sin ninguna fecha

# Cambios

## ADDED Requirements

### Requirement: En papel, lo que se calcula

Junto a una pregunta que se calcula, la hoja debe (MUST) decir que se puede dejar en blanco. Un enlace con respuestas ya puestas no debe (MUST NOT) ofrecer esa pregunta.

#### Scenario: El importe en la hoja

- **GIVEN** un formulario con un importe que se calcula
- **WHEN** alguien lo imprime
- **THEN** junto al importe lee «Se calcula con lo demás: la puedes dejar en blanco»

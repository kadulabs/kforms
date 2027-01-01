# Cambios

## ADDED Requirements

### Requirement: Lo que aparece con una cantidad

Lo que depende de una cantidad, una fecha o una hora debe (MUST) aparecer en cuanto lo que se ha escrito lo cumple, y desaparecer si deja de cumplirlo.

#### Scenario: Pasa de una cantidad

- **GIVEN** una pregunta que aparece si el viaje cuesta 300 € o más
- **WHEN** alguien cambia 299,99 por 300
- **THEN** la pregunta aparece, y se dice que hay una más

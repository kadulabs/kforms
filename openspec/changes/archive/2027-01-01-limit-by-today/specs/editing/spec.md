# Cambios

## ADDED Requirements

### Requirement: Comparar con el día en que se responde

En las propiedades de una fecha se debe (MUST) poder elegir el día en que se responde, también si antes no hay ninguna otra fecha, y leer un ejemplo de lo que vale.

#### Scenario: La primera fecha del formulario

- **WHEN** alguien pulsa «No antes que otra fecha» en la primera fecha, y pone 15 días después
- **THEN** lee que si se responde el 10 de marzo, vale desde el 25

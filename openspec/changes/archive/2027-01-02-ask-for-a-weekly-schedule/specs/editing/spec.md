# Cambios

## ADDED Requirements

### Requirement: Decir cómo es un horario

En las propiedades de un horario se debe (MUST) poder decir entre qué fechas puede estar, qué días de la semana se pueden elegir, desde y hasta qué hora, y qué días no se cuentan, con su motivo.

#### Scenario: De lunes a jueves, y sin Navidad

- **GIVEN** un horario recién añadido
- **WHEN** alguien quita los viernes y añade «Navidad» con sus dos fechas
- **THEN** en la vista previa no se puede elegir el viernes, y los lunes de Navidad no se cuentan

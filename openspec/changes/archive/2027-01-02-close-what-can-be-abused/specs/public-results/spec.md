# Cambios

## ADDED Requirements

### Requirement: Casi todo el mundo ha elegido lo mismo

Si en una pregunta cada persona puede elegir varias opciones, no se debe (MUST NOT) decir cuántas han elegido una cuando la han dejado sin elegir menos de tres.

#### Scenario: Sólo falta una persona

- **GIVEN** una pregunta con varias opciones que han respondido catorce personas, y una opción que han elegido trece
- **WHEN** alguien lee los resultados publicados
- **THEN** de esa opción pone que no se dice

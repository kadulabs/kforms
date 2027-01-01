# Cambios

## ADDED Requirements

### Requirement: El límite de cada persona

Cuando un límite depende de otra respuesta, el error debe (MUST) decir la fecha, la hora o el número que le toca a esa persona, y debe (MUST) desaparecer también si lo que se corrige es la otra respuesta.

#### Scenario: Corregir la ida

- **GIVEN** alguien que ha puesto una vuelta anterior a la ida, y lee a partir de qué día puede volver
- **WHEN** cambia el día de ida por uno anterior
- **THEN** la vuelta está bien, sin tocarla

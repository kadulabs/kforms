# Cambios

## ADDED Requirements

### Requirement: Rellenar un horario

Mientras se rellena un horario se debe (MUST) ver cuántas sesiones y cuántas horas salen, qué días no se cuentan y por qué, y todas las fechas si se piden. Lo que está mal se debe (MUST) decir en su casilla. En una pantalla de 320 píxeles, cada franja debe (MUST) ser una ficha.

#### Scenario: Los lunes de un curso

- **GIVEN** un horario donde no se cuenta Semana Santa
- **WHEN** alguien pone del 1 de marzo al 11 de abril, los lunes de 10:00 a 12:00
- **THEN** lee que son 4 sesiones y 8 horas, y qué dos lunes caen en Semana Santa

#### Scenario: Todavía no está entero

- **WHEN** alguien ha puesto las fechas y ninguna hora
- **THEN** lee que ahí saldrán los días, y no un cero

# Cambios

## ADDED Requirements

### Requirement: Las fechas de un horario en su propia hoja

La hoja de cálculo debe (MUST) tener una hoja más por cada horario del formulario, con una línea por cada fecha que sale: el número de la respuesta, la fecha, el día de la semana y sus horas. Al abrir una respuesta, las fechas se deben (MUST) poder ver.

#### Scenario: Ver quién coincide

- **GIVEN** dos personas que piden un aula los lunes a horas que se pisan
- **WHEN** quien ve las respuestas ordena esa hoja por fecha y por hora
- **THEN** las dos salen una detrás de otra en cada lunes

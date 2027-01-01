# Cambios

## ADDED Requirements

### Requirement: Cómo se reparten las horas

El resumen de una pregunta de hora debe (MUST) decir la primera, la última y cuántas hay en cada tramo. Los tramos deben (MUST) ser seguidos e iguales, de los que usa la gente: de un cuarto, de media hora, de una hora o de dos.

#### Scenario: Pocas horas distintas

- **GIVEN** respuestas a las 09:30, a las 10:30 y a las 10:30
- **WHEN** alguien mira el resumen
- **THEN** hay una columna para las 09:30, otra vacía para las 10:00 y otra con dos para las 10:30

#### Scenario: A lo largo de todo el día

- **GIVEN** respuestas desde las 00:00 hasta las 23:59
- **WHEN** alguien mira el resumen
- **THEN** no hay más de doce columnas, y pone que cada una empieza a la hora que se lee debajo

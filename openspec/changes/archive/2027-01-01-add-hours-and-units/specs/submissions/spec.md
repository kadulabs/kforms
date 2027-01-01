# Cambios

## ADDED Requirements

### Requirement: Descargar cantidades y horas

En una descarga, un número que es de algo se debe (MUST) dar como un número, y de qué es se debe (MUST) leer en el título de su columna. En la hoja de cálculo, una hora se debe (MUST) dar como una hora.

#### Scenario: Una columna de importes

- **GIVEN** una pregunta «El viaje», en euros
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** la columna se llama «El viaje (€)», y se puede sumar

#### Scenario: Una columna de horas

- **GIVEN** una pregunta de hora
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** se puede ordenar por ella, de la primera a la última del día

# Cambios

## ADDED Requirements

### Requirement: Las filas de una tabla en su propia hoja

La hoja de cálculo debe (MUST) tener una hoja más por cada tabla del formulario, con una línea por cada fila y el número de la respuesta a la que pertenece. Un número, una fecha y una hora se deben (MUST) dar como lo que son. Si las columnas de la tabla han cambiado, deben (MUST) estar todas.

#### Scenario: Sumar los gastos de hotel

- **GIVEN** dos respuestas, una con un tren y un hotel, y otra con un hotel
- **WHEN** quien ve las respuestas abre la hoja de cálculo por la hoja de los gastos
- **THEN** hay tres líneas, con el número de su respuesta, y los importes de los hoteles se pueden filtrar y sumar

#### Scenario: Una columna que ya no se pide

- **GIVEN** una respuesta con la fecha de cada gasto
- **WHEN** se publica otra versión sin esa columna, y alguien descarga la hoja de cálculo
- **THEN** la fecha sigue ahí, en la última columna

#### Scenario: Dos tablas que se llaman igual

- **GIVEN** un formulario con dos tablas que se llaman «¿Qué gastos?»
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** una hoja se llama «Qué gastos» y la otra «Qué gastos (2)»

# Cambios

## ADDED Requirements

### Requirement: Leer una tabla

Al abrir una respuesta, una tabla se debe (MUST) leer como una tabla, sin las filas que se dejaron en blanco. En la lista de respuestas y en las descargas debe (MUST) ir en una sola columna, con el nombre de cada dato.

#### Scenario: Descargar los gastos

- **GIVEN** una respuesta con dos gastos, uno de ellos sin fecha
- **WHEN** quien ve las respuestas las descarga
- **THEN** en una casilla están los dos, cada dato con su nombre, y en el segundo no se habla de la fecha

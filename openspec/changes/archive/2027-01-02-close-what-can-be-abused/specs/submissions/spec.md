# Cambios

## MODIFIED Requirements

### Requirement: Descargar las respuestas

Las respuestas se deben (MUST) poder descargar en hoja de cálculo, CSV y JSON. Si hay una búsqueda, sólo las encontradas, y en el mismo orden. Lo que ha
escrito quien responde no se debe (MUST NOT) poder ejecutar como una fórmula.

#### Scenario: Una hoja de cálculo

- **WHEN** alguien descarga la hoja de cálculo
- **THEN** tiene una fila por respuesta y una columna por pregunta, con los números como números y las fechas como fechas

#### Scenario: Una fórmula en una respuesta

- **GIVEN** una respuesta que empieza por el signo igual
- **WHEN** se descarga y se abre con un programa de hojas de cálculo
- **THEN** se ve lo que se escribió, y no se calcula nada

#### Scenario: Una fórmula en medio

- **GIVEN** una respuesta con un punto y coma y detrás un signo igual
- **WHEN** se descarga el CSV y se abre con un programa que separa las columnas por puntos y comas
- **THEN** no se calcula nada

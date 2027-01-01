# Cambios

## ADDED Requirements

### Requirement: Una columna que se calcula

Una columna de número, fecha, hora o texto debe (MUST) poder calcularse con las columnas que van antes en su misma fila y con las preguntas que van antes de la tabla. El servidor debe (MUST) repetir el cálculo al recibir la respuesta. En una fila en blanco no se debe (MUST NOT) calcular nada, y al menos una columna se debe (MUST) rellenar.

#### Scenario: Los kilómetros por su precio

- **GIVEN** una tabla de viajes donde el importe son los kilómetros por 0,26
- **WHEN** alguien envía un viaje de 120 kilómetros y dice que el importe es 500
- **THEN** se guarda 31,20

#### Scenario: Una fila en blanco no cuenta

- **GIVEN** una tabla con una columna que siempre vale 40
- **WHEN** alguien rellena la segunda fila y deja en blanco la primera
- **THEN** la respuesta tiene una sola fila

#### Scenario: Una columna que va después

- **WHEN** la fórmula de una columna usa otra que está a su derecha
- **THEN** la definición no es correcta, y dice en qué columna

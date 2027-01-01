# Cambios

## ADDED Requirements

### Requirement: Leer lo que se calcula en cada fila

Lo que se calcula en una fila debe (MUST) verse en su casilla en cuanto se sabe, sin que se pueda escribir en ella. Si se pasa de sus límites, se debe (MUST) decir ahí mismo y no dejar enviar. Al añadir una fila, el foco debe (MUST) ir a la primera casilla que se rellena.

#### Scenario: Dos viajes y su total

- **GIVEN** una tabla de viajes que calcula el importe de cada uno, y debajo su suma
- **WHEN** alguien escribe 100 kilómetros en la primera fila y 50 en la segunda
- **THEN** lee 26 € en una y 13 € en la otra, y 39 € en el total

#### Scenario: Un viaje que se pasa

- **GIVEN** esa tabla, con un máximo de 200 € por viaje
- **WHEN** alguien escribe 1.000 kilómetros
- **THEN** lee en la casilla del importe cuál es el máximo, y no puede enviar

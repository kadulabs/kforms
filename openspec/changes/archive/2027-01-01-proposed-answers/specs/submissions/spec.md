# Cambios

## ADDED Requirements

### Requirement: Ver lo que se había calculado

Al abrir una respuesta, si alguien cambió lo que se proponía, debajo se debe (MUST) leer lo calculado. En `.xlsx` y en `.csv`, detrás de una pregunta que se propone debe (MUST) haber una columna con lo calculado en cada respuesta. Debe (MUST) ser lo que salía con la versión que se respondió y el día en que se envió.

#### Scenario: Abrir una respuesta cambiada

- **GIVEN** alguien que puso 200 € donde se proponían 181,50 €
- **WHEN** quien la recibe la abre
- **THEN** lee 200 € y, debajo, «Calculado: 181,50 €»

#### Scenario: Comparar en la hoja de cálculo

- **GIVEN** un formulario con un importe que se propone
- **WHEN** alguien descarga las respuestas en `.csv`
- **THEN** detrás de «Importe (€)» está «Calculado: Importe (€)»

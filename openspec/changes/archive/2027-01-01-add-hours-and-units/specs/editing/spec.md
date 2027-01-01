# Cambios

## ADDED Requirements

### Requirement: Decir de qué es un número

En las propiedades de un número se debe (MUST) poder escribir de qué es, con 20 caracteres como máximo, y se debe (MUST) ver detrás del hueco mientras se escribe. Se debe (MUST) poder traducir.

#### Scenario: Pedir un importe

- **GIVEN** una pregunta de número en el editor
- **WHEN** alguien escribe `€` en «Unidad»
- **THEN** en la página se ve el símbolo detrás del hueco

### Requirement: Reconocer una hora en un documento

Al empezar con un documento, un hueco que pide una hora del día se debe (MUST) entender como una pregunta de hora. Si pide cuántas horas son, no.

#### Scenario: La hora de llegada

- **GIVEN** un impreso con «Hora de llegada: `____`» y «Horas de clase: `____`»
- **WHEN** alguien lo elige para empezar
- **THEN** la primera es una pregunta de hora, y la segunda no

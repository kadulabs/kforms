# Cambios

## MODIFIED Requirements

### Requirement: Nada que señale a nadie

Los resultados publicados no deben (MUST NOT) decir cuántas respuestas hay donde son menos de tres, ni ningún número con el que se pueda calcular que una persona, o dos, o todas, han respondido algo. No deben (MUST NOT) llevar textos,
ficheros ni datos de una persona, como su correo o su teléfono. Con menos de cinco respuestas no se deben (MUST NOT) publicar, ni enseñar una pregunta que haya respondido menos gente.

#### Scenario: Una opción que ha elegido una persona

- **GIVEN** una pregunta con catorce respuestas: nueve, cuatro y una
- **WHEN** alguien lee los resultados publicados
- **THEN** ve que la primera opción tiene nueve, que de la segunda no se dice, y que la tercera tiene menos de tres

#### Scenario: Todas las personas han dicho lo mismo

- **GIVEN** una pregunta en la que las ocho han elegido la misma opción
- **WHEN** alguien lee los resultados publicados
- **THEN** no ve cuántas la han elegido

#### Scenario: Lo escrito en «Otro»

- **GIVEN** cuatro personas que han marcado «Otro» y han escrito cuál
- **WHEN** alguien lee los resultados publicados
- **THEN** ve que son cuatro, y no lo que han escrito

#### Scenario: El número más alto

- **GIVEN** una pregunta que pide un número, y una sola persona que ha puesto 98
- **WHEN** alguien lee los resultados publicados
- **THEN** el último grupo dice desde qué número va, y no hasta cuál

#### Scenario: Cuatro respuestas

- **GIVEN** un formulario con cuatro respuestas
- **WHEN** quien lo creó mira el resumen
- **THEN** el botón para publicarlos no hace nada, y pone por qué

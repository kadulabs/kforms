# Cambios

## ADDED Requirements

### Requirement: Escribir un cálculo

La fórmula se debe (MUST) leer y escribir con los nombres de las preguntas y con las funciones en castellano. Se debe (MUST) poder añadir cualquier pregunta de antes, sus opciones y cualquier función desde una lista, sin escribir su nombre. Lo que está mal se debe (MUST) decir debajo, cuando se deja de escribir.

#### Scenario: Añadir el importe

- **GIVEN** un formulario con «¿Cuántas noches?»
- **WHEN** alguien añade un cálculo, elige esa pregunta en la lista y escribe `* 40`
- **THEN** lee `[¿Cuántas noches?] * 40`, y sobre la pregunta, «Se calcula con ¿Cuántas noches?»

#### Scenario: Cambia el nombre de la pregunta

- **GIVEN** una fórmula con «¿Cuántas noches?»
- **WHEN** alguien cambia el texto de esa pregunta por «Noches»
- **THEN** en la fórmula se lee `[Noches]`, y sigue calculando lo mismo

#### Scenario: Se copia la página

- **GIVEN** una página con las noches y el importe
- **WHEN** alguien la duplica
- **THEN** el importe de la copia se calcula con las noches de la copia

### Requirement: Probar un cálculo

Junto a la fórmula se debe (MUST) poder responder las preguntas que usa y ver qué sale. Esas respuestas no se deben (MUST NOT) guardar.

#### Scenario: Ver qué sale con tres noches

- **GIVEN** una fórmula con las noches y el tipo de habitación
- **WHEN** alguien abre «Pruébalo», pone 3 noches y elige la doble
- **THEN** lee el importe que saldría

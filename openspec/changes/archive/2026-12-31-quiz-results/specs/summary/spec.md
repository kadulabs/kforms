# Cambios

## ADDED Requirements

### Requirement: Las notas de un cuestionario

El resumen de un cuestionario debe (MUST) decir la nota media, la mediana, la más baja, la más alta y cuántas personas hay en cada tramo. Sólo deben (MUST) contar las notas a las que no les falta nada
por corregir, y se debe (MUST) decir cuántas faltan. No debe (MUST NOT) decir de quién es ninguna.

#### Scenario: Faltan notas por corregir

- **GIVEN** un cuestionario con 24 respuestas, cinco de ellas con algo por corregir
- **WHEN** alguien abre su resumen
- **THEN** la media es la de las otras 19
- **AND** lee que faltan cinco notas, con un enlace para corregirlas

#### Scenario: Ninguna nota está terminada

- **WHEN** a todas les falta algo por corregir
- **THEN** no hay ninguna media, y sí los aciertos de lo que se corrige solo

#### Scenario: No todas las personas responden las mismas preguntas

- **GIVEN** un cuestionario en el que unas personas responden 8 puntos y otras 10
- **WHEN** alguien abre su resumen
- **THEN** la media y el reparto están en porcentaje

#### Scenario: Un formulario sin puntos

- **WHEN** alguien abre su resumen
- **THEN** no dice nada de notas ni de aciertos

### Requirement: Los aciertos de cada pregunta

El resumen de un cuestionario debe (MUST) decir de cada pregunta con puntos qué parte de las personas la acierta, la acierta en parte, no la acierta o la deja sin responder, y señalar en su gráfico
cuál es la correcta. Lo que está por corregir no debe (MUST NOT) contar.

#### Scenario: Una pregunta que casi nadie acierta

- **GIVEN** una pregunta que aciertan 6 de 24 personas
- **WHEN** alguien mira los aciertos de cada pregunta
- **THEN** lee que la acierta un 25 %, al lado de las demás

#### Scenario: Una respuesta escrita de varias maneras

- **GIVEN** una pregunta de texto que se corrige sola, en la que se ha escrito «La hoja» y «la hoja.»
- **WHEN** alguien mira su gráfico
- **THEN** las dos cuentan como la misma, y lo que vale va primero

#### Scenario: Una pregunta corregida sólo a medias

- **GIVEN** una pregunta que corrige una persona, con 19 respuestas corregidas de 24
- **WHEN** alguien mira sus aciertos
- **THEN** se calculan sobre 19, y lo dice

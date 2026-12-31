# Cambios

## ADDED Requirements

### Requirement: Descargar lo corregido en un cuestionario

Las respuestas que se descargan de un cuestionario deben (MUST) llevar la nota de cada persona, la nota máxima, los puntos de cada pregunta y los comentarios. Una nota a la que le falta algo por
corregir debe (MUST) ir en blanco. No debe (MUST NOT) decir quién ha corregido.

#### Scenario: Pasa las notas a un acta

- **GIVEN** un cuestionario con todas las notas terminadas
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** cada fila tiene la nota como un número, y detrás de cada pregunta, sus puntos

#### Scenario: Una nota a medias

- **GIVEN** una persona a la que le falta una pregunta por corregir
- **WHEN** alguien descarga las respuestas
- **THEN** su nota está en blanco y su estado es «Por corregir»
- **AND** los puntos de las demás preguntas están en su sitio

#### Scenario: Un comentario que parece una fórmula

- **GIVEN** un comentario que empieza por `=`
- **WHEN** alguien descarga las respuestas y las abre con una hoja de cálculo
- **THEN** es un texto, y no se calcula nada

#### Scenario: Un formulario que no es un cuestionario

- **WHEN** alguien descarga sus respuestas
- **THEN** no hay ninguna columna de notas ni de puntos

# Cambios

## MODIFIED Requirements

### Requirement: Ver sólo lo que falta por corregir

Si una persona corrige alguna pregunta, o las notas se publican más adelante, se debe (MUST) decir cuántas respuestas faltan por corregir, cuántas están corregidas sin publicar su nota y cuántas con ella publicada, y se debe (MUST) poder ver sólo unas u otras. En cada una se debe (MUST) leer cuántas preguntas le faltan.

#### Scenario: Se corrige la última

- **GIVEN** una tabla en la que se ven sólo las que faltan, y queda una
- **WHEN** alguien la corrige y vuelve a la tabla
- **THEN** lee que no queda ninguna por corregir, y puede verlas todas

## ADDED Requirements

### Requirement: Publicar las notas

Quien edita un cuestionario debe (MUST) poder publicar la nota de una persona, de las que elija o de todas las que se ven en la tabla. Antes de hacerlo debe (MUST) leer cuántas son y qué verá cada persona. Las que faltan por corregir no se deben (MUST NOT) publicar. Quien sólo ve las respuestas no debe (MUST NOT) poder publicarlas.

#### Scenario: Faltan dos por corregir

- **GIVEN** un cuestionario con seis respuestas, y dos por corregir
- **WHEN** quien lo edita pulsa «Publicar las notas» y lo confirma
- **THEN** se publican cuatro, y antes ha leído que las otras dos no

#### Scenario: Sólo las de un grupo

- **GIVEN** una tabla en la que alguien ha buscado «Grupo B»
- **WHEN** publica las notas
- **THEN** se publican las de lo que ha encontrado, y las demás siguen como estaban

### Requirement: Cambiar una nota ya publicada

Lo que se cambia en una respuesta con la nota publicada se debe (MUST) ver en el momento, y quien corrige lo debe (MUST) leer antes de hacerlo. Se debe (MUST) poder volver a ocultar una nota, y antes leer que puede que ya la hayan leído.

#### Scenario: Tenía razón

- **GIVEN** una persona con la nota publicada, que escribe a quien ha corregido porque falta medio punto
- **WHEN** quien ha corregido le pone ese medio punto
- **THEN** esa persona lee la nota nueva al volver a abrir su envío, sin que nadie publique otra vez

#### Scenario: Se publican por error

- **WHEN** alguien publica todas las notas antes de tiempo y las oculta
- **THEN** quien respondió vuelve a leer que su nota no se ha publicado

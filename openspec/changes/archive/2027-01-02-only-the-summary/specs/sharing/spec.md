# Cambios

## ADDED Requirements

### Requirement: Ver sólo el resumen

Quien tiene un formulario debe (MUST) poder hacer que una persona o un grupo vea sólo su resumen, con los filtros y las comparaciones. No debe (MUST NOT) poder abrir, descargar ni cambiar ninguna respuesta, ni recibir avisos de las que llegan.

#### Scenario: La dirección de un centro

- **GIVEN** una encuesta con 120 respuestas
- **WHEN** quien la tiene añade a una persona y elige «Ver sólo el resumen»
- **THEN** esa persona tiene la encuesta en «Mis formularios», y al abrirla ve los gráficos de las 120
- **AND** no tiene la tabla, ni las dudas, ni nada que revisar

#### Scenario: Con la dirección de una respuesta

- **WHEN** esa persona abre la dirección de una respuesta, o de una descarga
- **THEN** no la ve

#### Scenario: Entra también de otra manera

- **GIVEN** una persona que ve sólo el resumen, y que está en un grupo que ve las respuestas
- **WHEN** abre el formulario
- **THEN** ve las respuestas

#### Scenario: Recibía avisos

- **GIVEN** una persona que veía las respuestas y recibía un correo con cada una
- **WHEN** quien tiene el formulario le deja ver sólo el resumen
- **THEN** no le llega ninguno más

### Requirement: El resumen no enseña una respuesta

A quien ve sólo el resumen, Kadu Forms no le debe (MUST NOT) enseñar lo que alguien ha escrito con sus palabras ni los ficheros, ni lo que han respondido una o dos personas. Debe (MUST) decirle por qué no está.

#### Scenario: Un texto

- **GIVEN** una pregunta que se responde escribiendo, con 40 respuestas
- **WHEN** abre el resumen quien ve sólo el resumen
- **THEN** pone que son 40, y que lo escrito sólo lo lee quien puede ver las respuestas

#### Scenario: Un filtro que deja dos

- **WHEN** elige en los gráficos opciones que sólo cumplen dos respuestas
- **THEN** no ve ningún gráfico, y lee que hay menos de tres
- **AND** puede quitar el filtro

#### Scenario: Un grupo pequeño

- **WHEN** compara según la facultad, y de una sólo hay una respuesta
- **THEN** esa facultad no está, y debajo del gráfico pone que falta un grupo

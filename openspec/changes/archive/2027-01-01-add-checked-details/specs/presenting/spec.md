# Cambios

## MODIFIED Requirements

### Requirement: No señalar a nadie en la sala

Los resultados de una pregunta con menos de cinco respuestas y lo que las personas han escrito deben (MUST) empezar ocultos, hasta que quien presenta los enseñe. Los ficheros, lo escrito en «Otro» y lo que dice quién es alguien, como un correo, un teléfono o un documento de identidad, no se deben (MUST NOT) proyectar.

#### Scenario: Sólo han respondido tres personas

- **GIVEN** una pregunta con tres respuestas
- **WHEN** se llega a ella
- **THEN** se ven sus opciones y por qué no se ven los resultados, y quien presenta los puede enseñar

#### Scenario: Una pregunta de texto

- **GIVEN** una pregunta de texto con veinte respuestas
- **WHEN** se llega a ella
- **THEN** no se lee ninguna hasta que quien presenta lo pide

#### Scenario: Llega un texto mientras se leen otros

- **GIVEN** cuatro textos proyectados
- **WHEN** llega otro
- **THEN** los que se están leyendo no se mueven, y pone que ha llegado uno más

#### Scenario: Una pregunta de correo

- **GIVEN** un formulario que pide el correo
- **WHEN** se pasa de pregunta
- **THEN** esa se salta

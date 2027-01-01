# presenting Specification

## Purpose

Proyectar un formulario en una sala: cómo se responde y qué va saliendo en cada pregunta. El resumen que se lee de cerca está en `summary`.

## Requirements

### Requirement: Proyectar cómo se responde

Quien puede ver las respuestas de un formulario publicado debe (MUST) poder abrir una página para un proyector con su título, su código QR, su dirección corta y cuántas respuestas hay. Si no tenía dirección corta y quien presenta lo creó, se debe (MUST) crear en ese momento.

#### Scenario: La sala responde con el móvil

- **GIVEN** un formulario publicado sin dirección corta
- **WHEN** quien lo creó pulsa «Presentar»
- **THEN** la sala ve el código QR y una dirección corta, y los dos llevan al formulario

#### Scenario: Ya está cerrado

- **GIVEN** un formulario cerrado con respuestas
- **WHEN** alguien lo presenta
- **THEN** lee que ya no se puede responder en lugar de la dirección, y puede enseñar los resultados

#### Scenario: Lo presenta otra persona

- **GIVEN** una persona con la que se han compartido las respuestas
- **WHEN** abre el resumen
- **THEN** también lo puede presentar

### Requirement: Enseñar los resultados según llegan

Cada pregunta debe (MUST) verse en una pantalla, con cuántas personas la han respondido y con sus resultados, que deben (MUST) cambiar solos cuando llega otra respuesta.

#### Scenario: Llega una respuesta

- **GIVEN** una pregunta proyectada con sus resultados
- **WHEN** alguien de la sala responde
- **THEN** los resultados cambian en unos segundos, sin que nadie toque nada

#### Scenario: Se corta la conexión

- **GIVEN** una pregunta proyectada con sus resultados
- **WHEN** el ordenador se queda sin conexión
- **THEN** se siguen viendo los últimos, y pone que puede haber más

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

### Requirement: Manejarlo sin ratón

Todo lo que se hace al presentar se debe (MUST) poder hacer con el teclado, y pasar de pregunta, con un mando de presentaciones. Las teclas que son una letra se deben (MUST) poder apagar.

#### Scenario: Un mando de presentaciones

- **GIVEN** una pregunta proyectada
- **WHEN** se pulsa «adelante» en el mando
- **THEN** se ve la siguiente

#### Scenario: Se dicta al ordenador

- **GIVEN** una persona que ha apagado las letras
- **WHEN** su programa escribe una
- **THEN** no pasa nada, y las flechas siguen funcionando

### Requirement: Repasar un cuestionario en clase

Al presentar un cuestionario, los resultados deben (MUST) empezar ocultos. La respuesta correcta sólo se debe (MUST) ver cuando la pide quien presenta, y se debe (MUST) esconder al pasar a otra
pregunta. Nada de lo que se proyecta antes debe (MUST NOT) decir cuál es, y no se deben (MUST NOT) proyectar las notas.

#### Scenario: La sala lo piensa antes

- **GIVEN** un cuestionario con treinta respuestas
- **WHEN** se llega a una pregunta
- **THEN** se ven sus opciones, sin los resultados y sin la correcta

#### Scenario: Enseña la correcta

- **GIVEN** una pregunta proyectada, con los resultados o sin ellos
- **WHEN** quien presenta pulsa C
- **THEN** la correcta está señalada
- **AND** al pasar a la siguiente pregunta no se ve la suya

#### Scenario: Una pregunta de ordenar

- **WHEN** se llega a ella con los resultados ocultos
- **THEN** las opciones no están en el orden correcto

#### Scenario: Una pregunta que corrige una persona

- **WHEN** se llega a ella
- **THEN** no hay ningún botón para enseñar la correcta

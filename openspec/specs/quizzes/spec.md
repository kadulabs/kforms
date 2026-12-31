# quizzes Specification

## Purpose

Convertir un formulario en un cuestionario: los puntos de cada pregunta, su respuesta correcta y lo que se dice de ella, sin que llegue a quien responde.

## Requirements

### Requirement: Convertir un formulario en cuestionario

Quien edita un formulario debe (MUST) poder decir que es un cuestionario, y dejar de decirlo, en cualquier momento. Al dejar de serlo, los puntos y las respuestas correctas deben (MUST) guardarse, y no deben (MUST NOT) tener ningún efecto.

#### Scenario: Se arrepiente dos veces

- **GIVEN** un cuestionario con puntos en todas sus preguntas
- **WHEN** alguien quita la marca de «Es un cuestionario» y más tarde la vuelve a poner
- **THEN** cada pregunta tiene los puntos y la correcta que tenía

### Requirement: Puntos de cada pregunta

En un cuestionario, cada pregunta puede tener de 0 a 1000 puntos, con dos decimales como mucho. Sin puntos no cuenta para la nota. El correo, la valoración y la recomendación no deben (MUST NOT) poder tenerlos. El editor debe (MUST) decir cuántos suman todas.

#### Scenario: Un punto a cada una

- **GIVEN** un cuestionario recién convertido, con tres preguntas y una dirección de correo
- **WHEN** alguien pulsa «Poner 1 punto a cada pregunta»
- **THEN** hay 3 puntos en total, y el correo no sale en la lista

#### Scenario: Demasiados decimales

- **WHEN** alguien escribe 2,555 puntos
- **THEN** lee que sólo se admiten dos decimales, y la pregunta sigue valiendo lo que valía

### Requirement: La respuesta correcta

Cada pregunta con puntos debe (MUST) poder decir cuál es su respuesta correcta, o cuáles. Las de varias opciones, las escalas por filas y las de ordenar deben (MUST) poder repartir los puntos o darlos sólo si está todo bien. Los textos de varias líneas y los ficheros los corrige siempre una persona.

#### Scenario: Un número con margen

- **GIVEN** una pregunta de número sin decimales
- **WHEN** alguien escribe que la correcta es 4,2 con un margen de 0,1
- **THEN** lee que vale cualquier número de 4,1 a 4,3, y la pregunta pasa a admitir un decimal

#### Scenario: Varias maneras de escribirlo

- **WHEN** alguien escribe como correctas «ficha de seguridad» y «FDS»
- **THEN** debajo de la pregunta se lee que valen las dos

#### Scenario: Se elimina la opción correcta

- **GIVEN** una pregunta con una sola opción correcta
- **WHEN** alguien elimina esa opción
- **THEN** la pregunta vuelve a avisar de que falta marcar la correcta

### Requirement: Mensajes y explicación

En las preguntas con opciones se debe (MUST) poder escribir un mensaje para quien elija cada una. En todas las que tienen puntos se debe (MUST) poder escribir una explicación de la correcta, con formato. Los dos deben (MUST) poder traducirse.

#### Scenario: Por qué no es ésa

- **WHEN** alguien escribe un mensaje para una opción que no es la correcta
- **THEN** la pregunta dice que tiene un mensaje, y el texto sale en la lista de los que se traducen

### Requirement: Quien responde no recibe las respuestas correctas

Nada de lo que el servidor manda a quien puede responder debe (MUST NOT) contener las respuestas correctas, los mensajes ni las explicaciones. Cada pregunta debe (MUST) decir cuántos puntos vale. Lo que se pide ordenar debe (MUST) llegar en un orden que no dependa del correcto.

#### Scenario: Mira lo que ha recibido su navegador

- **GIVEN** un cuestionario publicado
- **WHEN** alguien busca en todo lo que ha recibido su navegador al abrirlo
- **THEN** encuentra los puntos de cada pregunta, y ninguna respuesta correcta

#### Scenario: Le dan el enlace de la plantilla

- **GIVEN** un cuestionario compartido como plantilla
- **WHEN** alguien abre ese enlace con su cuenta
- **THEN** ve también las respuestas correctas, y quien lo compartió lo había leído antes de crear el enlace

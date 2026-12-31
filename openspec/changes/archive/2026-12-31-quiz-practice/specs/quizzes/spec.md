# Cambios

## ADDED Requirements

### Requirement: Practicar antes de enviar

Quien edita un cuestionario debe (MUST) poder decir que es para practicar. Entonces quien responde debe (MUST) poder comprobar cada respuesta antes de enviar, y cambiarla. Sólo se puede si al enviar se ve todo y no hay tiempo máximo. Con el modo práctica quitado, el servidor no debe (MUST NOT) comprobar nada antes de enviar.

#### Scenario: Falla y lo vuelve a pensar

- **GIVEN** un cuestionario para practicar
- **WHEN** alguien comprueba una respuesta que no es la correcta
- **THEN** lee que no la ha acertado y el mensaje de lo que eligió, y puede cambiarla y comprobarla otra vez, o pedir la correcta

#### Scenario: Le pone un tiempo máximo

- **GIVEN** un cuestionario para practicar
- **WHEN** quien lo edita le pone un tiempo máximo
- **THEN** lee por qué no se puede practicar, y quien responde ya no puede comprobar

#### Scenario: Pregunta por una sin que sea para practicar

- **GIVEN** un cuestionario que no es para practicar
- **WHEN** alguien le pide al servidor que compruebe una respuesta
- **THEN** no le dice si está acertada

### Requirement: Lo que se lee al comprobar

Al comprobar una respuesta se debe (MUST) leer si está acertada, en parte o no, y en las que tienen partes, cuántas están bien. Si está acertada, también la explicación. Si no lo está, la correcta y la explicación sólo deben (MUST) salir al pedirlas. Las preguntas que corrige una persona deben (MUST) decir que no se pueden comprobar.

#### Scenario: Una fila de tres

- **GIVEN** una escala con tres filas, dos de ellas bien respondidas
- **WHEN** alguien la comprueba
- **THEN** lee «En parte», que tiene bien 2 de 3, y qué fila tiene que mirar otra vez

#### Scenario: Comprueba sin responder

- **WHEN** alguien pulsa «Comprobar» en una pregunta vacía
- **THEN** lee que tiene que responder primero, y no cuál es la correcta

### Requirement: Al practicar cuenta lo que se envía

La nota de un cuestionario para practicar debe (MUST) ser la de lo que se envía al final. Quien responde debe (MUST) leerlo antes de empezar. Cuántas veces se ha comprobado una pregunta, o si se ha pedido la correcta, no debe (MUST NOT) guardarse.

#### Scenario: La acierta a la tercera

- **GIVEN** alguien que ha comprobado una pregunta tres veces
- **WHEN** la acierta en la tercera y envía
- **THEN** tiene todos sus puntos, y quien recibe las respuestas no sabe cuántas veces lo ha intentado

## MODIFIED Requirements

### Requirement: Quien responde no recibe las respuestas correctas

Antes de enviar, nada de lo que el servidor manda a quien puede responder debe (MUST NOT) contener las respuestas correctas, los mensajes ni las explicaciones, salvo los de una pregunta que se comprueba al practicar. Cada pregunta debe (MUST) decir cuántos puntos vale. Lo que se pide ordenar debe (MUST) llegar en un orden que no dependa del correcto.

#### Scenario: Mira lo que ha recibido su navegador

- **GIVEN** un cuestionario publicado
- **WHEN** alguien busca en todo lo que ha recibido su navegador al abrirlo
- **THEN** encuentra los puntos de cada pregunta, y ninguna respuesta correcta

#### Scenario: Le dan el enlace de la plantilla

- **GIVEN** un cuestionario compartido como plantilla
- **WHEN** alguien abre ese enlace con su cuenta
- **THEN** ve también las respuestas correctas, y quien lo compartió lo había leído antes de crear el enlace

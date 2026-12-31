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

Antes de enviar, nada de lo que el servidor manda a quien puede responder debe (MUST NOT) contener las respuestas correctas, los mensajes ni las explicaciones, salvo los de una pregunta que se comprueba al practicar. Cada pregunta debe (MUST) decir cuántos puntos vale. Lo que se pide ordenar debe (MUST) llegar en un orden que no dependa del correcto.

#### Scenario: Mira lo que ha recibido su navegador

- **GIVEN** un cuestionario publicado
- **WHEN** alguien busca en todo lo que ha recibido su navegador al abrirlo
- **THEN** encuentra los puntos de cada pregunta, y ninguna respuesta correcta

#### Scenario: Le dan el enlace de la plantilla

- **GIVEN** un cuestionario compartido como plantilla
- **WHEN** alguien abre ese enlace con su cuenta
- **THEN** ve también las respuestas correctas, y quien lo compartió lo había leído antes de crear el enlace

### Requirement: Calcular la nota

Al enviar un cuestionario se deben (MUST) sumar los puntos de cada pregunta, con la versión que se respondió. Una pregunta que se puntúa por partes debe (MUST) dar los puntos de las acertadas. Lo que no se responde vale 0. Sólo cuentan las preguntas que le han salido a esa persona.

#### Scenario: Marca una de más

- **GIVEN** una pregunta de varias opciones que vale 2 puntos por partes, con dos correctas
- **WHEN** alguien marca las dos correctas y otra que no lo es
- **THEN** tiene 1 punto

#### Scenario: Lo escribe a su manera

- **GIVEN** una pregunta de texto cuya correcta es «Ficha de seguridad»
- **WHEN** alguien escribe «ficha de seguridad.»
- **THEN** está acertada

#### Scenario: Se cambia la correcta y se vuelve a publicar

- **GIVEN** alguien que ya ha enviado un cuestionario
- **WHEN** quien lo creó cambia una respuesta correcta y lo publica, sin pedir que se corrija otra vez
- **THEN** esa persona tiene la nota que tenía

### Requirement: Lo que corrige una persona

Las preguntas que no se corrigen solas y se han respondido deben (MUST) quedar por corregir. Mientras haya alguna, la nota debe (MUST) decir que es por ahora, cuántas faltan y cuántos puntos suman. El total no debe (MUST NOT) contarlas todavía.

#### Scenario: Faltan dos por leer

- **GIVEN** un cuestionario de 10 puntos, con dos preguntas de 1 punto que corrige una persona
- **WHEN** alguien lo responde entero
- **THEN** lee su nota de 8 por ahora, y que faltan 2 preguntas, de 2 puntos en total

### Requirement: Qué ve quien responde de su nota

Quien edita un cuestionario debe (MUST) poder elegir qué ve al enviar quien responde: nada, su nota, también si ha acertado cada pregunta, o también las correctas y las explicaciones. El cambio debe (MUST) valer al momento, también para lo ya enviado. El servidor no debe (MUST NOT) mandar más de lo elegido.

#### Scenario: Sus aciertos, y no las correctas

- **GIVEN** un cuestionario en el que se ven la nota y los aciertos
- **WHEN** alguien falla una pregunta y envía
- **THEN** lee que no la ha acertado y el mensaje de la opción que eligió, y en lo que recibe su navegador no está cuál era la correcta

#### Scenario: Cuando ya han terminado

- **GIVEN** un examen en el que no se veía nada, y que ya está cerrado
- **WHEN** quien lo creó elige que se vea todo
- **THEN** cada persona encuentra en «Mis envíos» su nota y las respuestas correctas, sin que se publique otra vez

### Requirement: Saber antes de empezar si se verá la nota

Quien abre un cuestionario debe (MUST) leer cuántos puntos hay en total y si verá su nota al enviar o más adelante. Si no todas las personas responden las mismas preguntas, no se debe (MUST NOT) decir un total.

#### Scenario: Abre la dirección

- **GIVEN** un cuestionario de 10 puntos en el que se ve la nota
- **WHEN** alguien lo abre
- **THEN** lee «10 puntos en total. Al enviar ves la tuya.»

### Requirement: La nota no se queda en el navegador

Quien responde sin cuenta debe (MUST) ver su nota al enviar, y leer que después no la podrá volver a ver. Al salir de esa página, la nota y las respuestas correctas no deben (MUST NOT) quedar en el navegador.

#### Scenario: Vuelve atrás en un ordenador de un aula

- **GIVEN** alguien que ha enviado un cuestionario sin cuenta y ha salido de la página
- **WHEN** otra persona vuelve a ella con el historial
- **THEN** lee que la respuesta se ha recibido, y no la nota

### Requirement: Probar la nota

La vista previa debe (MUST) calcular la nota de lo que se escriba en ella, y enseñar lo mismo que verá quien responda.

#### Scenario: Comprueba sus propias respuestas correctas

- **WHEN** quien edita rellena la vista previa y pulsa «Enviar»
- **THEN** ve la nota que tendría, y no llega ninguna respuesta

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

### Requirement: Cuándo se ve la nota

Quien edita un cuestionario debe (MUST) poder elegir si quien responde ve su nota al enviar o cuando se publique. Lo que corrige una persona, puntos y comentarios, no se debe (MUST NOT) mandar a quien respondió hasta que se publique su nota. Si alguien no va a poder leerla, quien edita debe (MUST) leer por qué, en los ajustes y antes de publicar el formulario.

#### Scenario: Un examen con dos turnos

- **GIVEN** un cuestionario en el que la nota se ve cuando se publique
- **WHEN** alguien del primer turno lo envía
- **THEN** lee que su nota se publicará más adelante, y en lo que recibe su navegador no está si ha acertado

#### Scenario: Sin cuenta

- **WHEN** quien edita elige que la nota se vea más adelante, y el formulario no pide la cuenta ni ningún correo
- **THEN** lee que nadie podrá leerla, y qué puede hacer

### Requirement: Saber dónde llegará la nota

Quien envía un cuestionario sin que se guarde quién es, y deja su correo, debe (MUST) leer a qué dirección le puede llegar un enlace para ver su nota, si le falta alguna parte por saber.

#### Scenario: Ha escrito mal su correo

- **GIVEN** un cuestionario sin cuenta, con una pregunta que corrige una persona
- **WHEN** alguien escribe su dirección con una errata y lo envía
- **THEN** lee la dirección que ha escrito, y se da cuenta antes de irse

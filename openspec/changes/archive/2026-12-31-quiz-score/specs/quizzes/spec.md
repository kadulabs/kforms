# Cambios

## MODIFIED Requirements

### Requirement: Quien responde no recibe las respuestas correctas

Antes de enviar, nada de lo que el servidor manda a quien puede responder debe (MUST NOT) contener las respuestas correctas, los mensajes ni las explicaciones. Cada pregunta debe (MUST) decir cuántos puntos vale. Lo que se pide ordenar debe (MUST) llegar en un orden que no dependa del correcto.

#### Scenario: Mira lo que ha recibido su navegador

- **GIVEN** un cuestionario publicado
- **WHEN** alguien busca en todo lo que ha recibido su navegador al abrirlo
- **THEN** encuentra los puntos de cada pregunta, y ninguna respuesta correcta

#### Scenario: Le dan el enlace de la plantilla

- **GIVEN** un cuestionario compartido como plantilla
- **WHEN** alguien abre ese enlace con su cuenta
- **THEN** ve también las respuestas correctas, y quien lo compartió lo había leído antes de crear el enlace

## ADDED Requirements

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
- **WHEN** quien lo creó cambia una respuesta correcta y lo publica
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

Quien abre un cuestionario debe (MUST) leer cuántos puntos hay en total y si verá su nota al enviar. Si no todas las personas responden las mismas preguntas, no se debe (MUST NOT) decir un total.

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

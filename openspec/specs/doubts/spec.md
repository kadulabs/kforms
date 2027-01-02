# doubts Specification

## Purpose

Que quien duda al rellenar un formulario lo pregunte sin salir de él, y que quien lo gestiona sepa qué no se entiende y lo pueda responder.

## Requirements

### Requirement: Preguntar sin salir del formulario

Si quien edita el formulario lo admite, quien lo responde debe (MUST) poder enviar una duda desde cualquier página, sobre una pregunta, un bloque o la página entera. No se debe (MUST NOT) perder nada de lo que lleva escrito. La duda debe (MUST) llegar con la versión y con aquello de lo que habla.

#### Scenario: Desde la ayuda que no ha bastado

- **GIVEN** una pregunta con «Más ayuda», en un formulario que admite dudas
- **WHEN** alguien la lee, dice que no le ha resuelto la duda y la escribe
- **THEN** la duda ya es sobre esa pregunta, y al enviarla puede volver a donde estaba

#### Scenario: Un formulario que no admite dudas

- **GIVEN** un formulario en el que nadie ha marcado que se puedan preguntar
- **WHEN** alguien lo responde
- **THEN** no ve dónde preguntar, y el servidor no acepta ninguna

#### Scenario: Muchas a la vez

- **GIVEN** una red desde la que han llegado 60 dudas en diez minutos
- **WHEN** llega otra
- **THEN** se rechaza, y quien la envía lee que espere, sin perder lo que ha escrito

### Requirement: Saber a quién responder

En un formulario que pide la cuenta, la duda debe (MUST) llevar el nombre de quien la envía, también si las respuestas son anónimas, y se le debe (MUST) decir antes. En los demás se debe (MUST) pedir un correo.

#### Scenario: Un formulario anónimo

- **GIVEN** un formulario anónimo que pide la cuenta
- **WHEN** alguien va a preguntar
- **THEN** lee que la duda lleva su nombre y que lo que responda en el formulario no

#### Scenario: No hay servidor de correo

- **GIVEN** una instalación sin servidor de correo y un formulario que no pide la cuenta
- **WHEN** alguien lo responde
- **THEN** no puede preguntar, porque no habría cómo hacerle llegar la respuesta

### Requirement: Decidir si se envía lo respondido

Lo que alguien ha respondido en la página sólo debe (MUST) ir con su duda si lo marca. Los ficheros no deben (MUST NOT) ir nunca. En un formulario anónimo no se debe (MUST NOT) poder.

#### Scenario: No dice nada

- **GIVEN** una página con preguntas ya respondidas
- **WHEN** alguien envía una duda sin marcar la casilla
- **THEN** quien gestiona lee la duda, y no lo que tenía respondido

### Requirement: Ver las dudas por pregunta

Quien ve todas las respuestas debe (MUST) poder leer las dudas juntas por aquello de lo que hablan, con la ayuda que tiene ahora, y saber cuántas hay sin responder. Quien sólo ve algunas respuestas no debe (MUST NOT) verlas.

#### Scenario: Tres sobre lo mismo

- **GIVEN** tres dudas sobre la carta de aceptación y una sobre las fechas
- **WHEN** quien gestiona abre «Dudas»
- **THEN** ve primero las tres de la carta, juntas, y puede abrir la ayuda de esa pregunta

### Requirement: Responder a una o a varias

Quien ve las dudas debe (MUST) poder responder lo mismo a varias personas que preguntaron sobre lo mismo, o decir que una no hace falta responderla. Una duda ya respondida no se debe (MUST NOT) cambiar.

#### Scenario: La misma respuesta

- **GIVEN** dos dudas iguales de dos personas
- **WHEN** quien gestiona escribe la respuesta, marca también la otra y envía
- **THEN** cada persona recibe la suya, y las dos dejan de estar sin responder

#### Scenario: Dos personas responden a la vez

- **GIVEN** una duda abierta por dos personas que gestionan el formulario
- **WHEN** las dos envían una respuesta
- **THEN** vale la primera, y la segunda lee que otra persona ya había respondido

### Requirement: Leer la respuesta donde se preguntó

Quien preguntó con su cuenta debe (MUST) leer la respuesta en la misma pregunta y en «Mis envíos». Además debe (MUST) llegar por correo, con la duda y la respuesta enteras. No se debe (MUST NOT) decir quién la ha escrito.

#### Scenario: Con la cuenta

- **GIVEN** una duda respondida, de alguien que entró con su cuenta
- **WHEN** vuelve a abrir el formulario
- **THEN** debajo de la pregunta pone «Respuesta a tu duda», y al pulsarlo la lee

#### Scenario: Sin cuenta

- **GIVEN** una duda enviada con un correo y sin entrar
- **WHEN** quien gestiona la responde
- **THEN** a ese correo le llegan la duda y la respuesta

### Requirement: Avisar de las dudas nuevas

Cuando llega una duda se debe (MUST) enviar un correo a quien lo haya pedido, con cuántas hay nuevas y sin decir qué preguntan. Quien permite que se pregunten lo debe (MUST) recibir sin pedirlo, y poder quitarlo. No debe (MUST NOT) llegar más de uno cada cuarto de hora, ni de una duda que ya está respondida.

#### Scenario: Dos seguidas

- **GIVEN** quien acaba de marcar «Se pueden preguntar dudas»
- **WHEN** llegan dos dudas a la vez
- **THEN** recibe un correo que dice que hay dos dudas nuevas, con un enlace para responderlas

#### Scenario: Alguien que también las responde

- **GIVEN** otra persona que ve todas las respuestas
- **WHEN** marca «Avisarme por correo» en «Dudas»
- **THEN** recibe un correo con las siguientes, y las demás personas leen que también se le avisa

#### Scenario: Deja de ver las respuestas

- **GIVEN** alguien que recibe los avisos
- **WHEN** le quitan el acceso al formulario
- **THEN** no le llega ninguno más

### Requirement: Ver todas las que esperan

Quien ve las respuestas de varios formularios debe (MUST) poder saber, desde cualquier página, cuántas dudas hay sin responder en todos, y llegar a cada una. Primero deben (MUST) ir las del formulario en el que alguien lleva más tiempo esperando.

#### Scenario: Dos formularios con dudas

- **GIVEN** un formulario con una duda de hace tres días y otro con dos de hoy
- **WHEN** quien gestiona los dos pulsa «Por revisar»
- **THEN** ve los dos, primero el de hace tres días, y el número de la cabecera las cuenta

### Requirement: Cambiar la ayuda desde las dudas

Quien edita el formulario debe (MUST) poder cambiar en «Dudas» la ayuda de aquello de lo que se pregunta, en todos los idiomas del formulario, con la que hay a la vista. Una respuesta se debe (MUST) poder añadir a la ayuda. La duda no se debe (MUST NOT) copiar: lleva cosas de quien pregunta.

#### Scenario: La respuesta, a la ayuda

- **GIVEN** una duda sobre una pregunta que ya tiene ayuda
- **WHEN** quien edita responde con «Añadirla también a la ayuda» marcado
- **THEN** la respuesta se envía y queda al final de la ayuda, sin publicar, para terminar de escribirla

#### Scenario: Deshacer

- **GIVEN** una ayuda que se acaba de publicar
- **WHEN** quien la ha publicado pulsa «Deshacer»
- **THEN** quien abre el formulario lee la de antes

#### Scenario: Quien sólo ve las respuestas

- **GIVEN** alguien que ve las respuestas y no edita el formulario
- **WHEN** abre «Dudas»
- **THEN** puede responderlas y no puede cambiar la ayuda

### Requirement: Decir si la ayuda ha bastado

En un formulario que admite dudas, al final de la ayuda que se abre se debe (MUST) preguntar si ha resuelto la duda. Quien dice que no debe (MUST) poder preguntarla en ese momento. No se debe (MUST NOT) guardar quién lo ha dicho ni cuándo.

#### Scenario: No ha bastado

- **GIVEN** una pregunta con «Más ayuda», en un formulario que admite dudas
- **WHEN** alguien la lee y pulsa «No» en «¿Te ha resuelto la duda?»
- **THEN** se abre la duda sobre esa pregunta, y queda contado que la ayuda no ha servido

#### Scenario: Sí ha bastado

- **GIVEN** la misma pregunta
- **WHEN** alguien pulsa «Sí»
- **THEN** lee «Gracias por decirlo», y no se le vuelve a preguntar mientras responde

#### Scenario: En una vista previa

- **GIVEN** quien edita el formulario, que lo está probando
- **WHEN** pulsa «Sí» o «No»
- **THEN** ve lo mismo que vería quien responde, y no se cuenta

### Requirement: Ver qué ayudas no sirven

Quien ve todas las respuestas debe (MUST) poder ver todas las ayudas que se abren, con cuántas veces han resuelto la duda y cuántas no, primero las que menos sirven. Sólo debe (MUST) contar lo que se ha dicho del texto que hay ahora. Quien edita el formulario las debe (MUST) poder cambiar ahí.

#### Scenario: Una ayuda de la que nadie pregunta

- **GIVEN** una ayuda de la que cinco personas han dicho que no les ha resuelto la duda, y ninguna ha preguntado
- **WHEN** quien gestiona el formulario pulsa «Ayudas» en «Dudas»
- **THEN** la ve la primera, con cuántas veces ha servido

#### Scenario: Otro texto

- **GIVEN** una ayuda de la que ya se ha dicho algo
- **WHEN** se publica con otro texto
- **THEN** se cuenta desde cero, y no si lo que cambia es otra cosa del formulario

### Requirement: Eliminar las dudas

Quien creó el formulario debe (MUST) poder eliminar una duda con su respuesta, o todas a la vez, después de confirmarlo. Las respuestas del formulario no se deben (MUST NOT) tocar. No se debe (MUST NOT) eliminar ninguna que no se le haya contado. Si la instalación no deja eliminar respuestas, tampoco se deben (MUST NOT) poder eliminar dudas.

#### Scenario: Alguien pide que se borren sus datos

- **GIVEN** una duda respondida, con el correo de quien la envió
- **WHEN** quien creó el formulario pulsa «Eliminar» debajo de ella y lo confirma
- **THEN** no está en ningún sitio, tampoco en «Mis envíos» de quien preguntó

#### Scenario: Llega otra mientras se decide

- **GIVEN** dos dudas, y quien creó el formulario a punto de eliminarlas todas desde «Ajustes»
- **WHEN** llega otra y después lo confirma
- **THEN** no se elimina ninguna, y lee que ha cambiado cuántas hay

#### Scenario: Quien sólo las responde

- **GIVEN** alguien que puede responder las dudas y no creó el formulario
- **WHEN** abre «Dudas»
- **THEN** no puede eliminarlas

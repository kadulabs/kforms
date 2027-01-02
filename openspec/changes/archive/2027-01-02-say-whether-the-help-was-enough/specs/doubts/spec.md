# Cambios

## ADDED Requirements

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

## MODIFIED Requirements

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

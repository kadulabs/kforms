# Cambios

## ADDED Requirements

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

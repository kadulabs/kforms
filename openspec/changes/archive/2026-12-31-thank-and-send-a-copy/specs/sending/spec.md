# sending

## ADDED Requirements

### Requirement: Lo que dice quien pregunta al terminar

Quien creó un formulario debe (MUST) poder escribir lo que se lee después de enviarlo, y decidir si se ofrece enviar otra respuesta. Ese mensaje no se debe (MUST NOT)
enseñar a quien no ha enviado nada.

#### Scenario: Con mensaje al terminar

- **GIVEN** un formulario con el mensaje «Te contestaremos en dos días»
- **WHEN** alguien lo envía
- **THEN** lee que ha llegado, ese mensaje y su número

#### Scenario: Enviar otra respuesta

- **GIVEN** un formulario que ofrece enviar otra
- **WHEN** alguien lo envía y pulsa «Enviar otra respuesta»
- **THEN** tiene el formulario en blanco, y lo que envíe es otra respuesta con otro número

#### Scenario: Otra, con una por persona

- **GIVEN** un formulario de una respuesta por persona
- **WHEN** quien lo creó abre sus ajustes
- **THEN** no puede elegir que se ofrezca otra, y lee por qué

### Requirement: Quedarse con lo respondido

Al terminar, quien responde debe (MUST) poder imprimir, o guardar en un PDF, lo que ha respondido. Al salir de esa página, no debe (MUST NOT) quedar en el navegador.

#### Scenario: Imprimir después de enviar

- **WHEN** alguien envía un formulario e imprime la página
- **THEN** en el papel están el título, el número, la fecha y cada pregunta con su respuesta

#### Scenario: Un ordenador que usan varias personas

- **GIVEN** alguien que ha enviado un formulario y ha vuelto al inicio
- **WHEN** otra persona vuelve atrás en el mismo navegador
- **THEN** no puede leer lo que se respondió

### Requirement: Una copia por correo

Quien creó un formulario que pide la cuenta debe (MUST) poder elegir que quien responde reciba por correo una copia, con el número, la fecha y la hora, el mensaje al
terminar y lo que ha respondido. Al principio no se debe (MUST NOT) enviar. Sólo debe (MUST) ir a la dirección comprobada de su cuenta.

#### Scenario: La recibe

- **GIVEN** un formulario que envía una copia
- **WHEN** alguien lo envía
- **THEN** lee a qué dirección va, y le llega

#### Scenario: Una copia, sin la cuenta

- **GIVEN** un formulario que puede responder cualquiera, o que es anónimo
- **WHEN** quien lo creó abre sus ajustes
- **THEN** no puede elegir que se envíe una copia, y lee por qué

#### Scenario: El servidor de correo no contesta

- **GIVEN** una respuesta que ya se ha guardado
- **WHEN** no se puede enviar su copia
- **THEN** se intenta otra vez más tarde, y llega una sola vez

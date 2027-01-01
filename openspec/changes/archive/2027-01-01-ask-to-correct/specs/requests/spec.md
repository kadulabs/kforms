# Cambios

## MODIFIED Requirements

### Requirement: Un formulario que es una solicitud

Quien edita un formulario debe (MUST) poder decir que es una solicitud. Cada envío debe (MUST) estar entonces en un solo estado: recibida, en revisión, por corregir, aceptada o denegada. Los que ya habían llegado deben (MUST) estar recibidos. Un cuestionario no puede ser una solicitud.

#### Scenario: Pedir una sala

- **GIVEN** un formulario publicado que es una solicitud
- **WHEN** alguien lo envía
- **THEN** su envío está recibido, y es de los que faltan por revisar

#### Scenario: Ya es un cuestionario

- **GIVEN** un cuestionario en el editor
- **WHEN** alguien quiere convertirlo en solicitud
- **THEN** no puede, y lee que no puede ser las dos cosas

#### Scenario: Deja de ser una solicitud

- **GIVEN** una solicitud con envíos aceptados
- **WHEN** se publica sin ser una solicitud
- **THEN** los estados no se ven en ningún sitio, y vuelven si lo es otra vez

## ADDED Requirements

### Requirement: Pedir que se corrija

Quien revisa una solicitud sin resolver debe (MUST) poder pedir que se corrija: qué hay que corregir en cada respuesta, también en las que están sin responder, un mensaje o las dos cosas, y hasta qué día. Ese día debe (MUST) entrar entero. Mientras tanto está por corregir, y no es de las que faltan por revisar.

#### Scenario: Falta una factura

- **GIVEN** una solicitud en revisión con una factura sin adjuntar
- **WHEN** quien la revisa marca esa respuesta, escribe por qué y elige el último día
- **THEN** está por corregir, y queda apuntado qué se ha pedido, quién y hasta cuándo

#### Scenario: No dice qué hay que corregir

- **GIVEN** alguien que ha marcado una respuesta y no ha escrito nada
- **WHEN** quiere seguir
- **THEN** no se pide nada, y lee que tiene que escribirlo

#### Scenario: No lo podría leer

- **GIVEN** una solicitud enviada sin cuenta y sin enlace
- **WHEN** alguien la revisa
- **THEN** no se le ofrece pedir que se corrija

### Requirement: Avisar de que hay que corregirla

Al pedirlo se debe (MUST) poder avisar por correo a quien la envió. El correo debe (MUST) decir que hay algo que corregir y hasta cuándo, y no debe (MUST NOT) decir qué. Si antes de que salga ya no hace falta, no debe (MUST NOT) decirlo.

#### Scenario: Lo lee otra persona

- **GIVEN** un buzón que miran varias personas
- **WHEN** llega el correo de una solicitud que hay que corregir
- **THEN** se lee hasta cuándo se puede, y nada de lo que se respondió ni de lo que se pide

### Requirement: Ver qué se ha corregido

Cuando se corrige, la solicitud debe (MUST) volver a estar en revisión y entre las que faltan por revisar. Quien la revisa debe (MUST) leer, en cada respuesta que ha cambiado, lo que ponía antes y lo que pone ahora, y lo que se explica. Los ficheros de antes se deben (MUST) poder abrir.

#### Scenario: Otra factura

- **GIVEN** una solicitud en la que se ha cambiado un fichero por otro
- **WHEN** quien la revisa la abre
- **THEN** ve los dos, y cuál es el de ahora

### Requirement: Si no se corrige

Mientras está por corregir, quien la revisa debe (MUST) poder cambiar lo que pide o el último día, dejar de pedirlo y resolverla. Cuando acaba el plazo debe (MUST) volver a las que faltan por revisar, y no se debe (MUST NOT) denegar sola.

#### Scenario: Se acaba el plazo

- **GIVEN** una solicitud por corregir cuyo último día fue ayer
- **WHEN** alguien mira la tabla
- **THEN** lee que está fuera de plazo, y «Siguiente por revisar» pasa por ella

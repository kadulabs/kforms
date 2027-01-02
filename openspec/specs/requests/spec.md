# requests Specification

## Purpose

Que quien recibe lo que se pide con un formulario lo acepte o no, y quede apuntado quién lo hizo y por qué.

## Requirements

### Requirement: Un formulario que es una solicitud

Quien edita un formulario debe (MUST) poder decir que es una solicitud. Cada envío debe (MUST) estar entonces en un solo estado: recibida, en revisión, por corregir, aceptada, denegada o retirada. Los que ya habían llegado deben (MUST) estar recibidos. Un cuestionario no puede ser una solicitud.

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

### Requirement: Aceptar o denegar una solicitud

Cualquiera que vea las respuestas debe (MUST) poder poner una en revisión, aceptarla o denegarla, desde la página en que la lee. Para denegarla debe (MUST) escribir por qué. Al aceptarla puede añadir un comentario, y decidir si lo lee quien la envió. Una resuelta se debe (MUST) poder volver a revisar.

#### Scenario: No se puede aceptar

- **GIVEN** una solicitud recibida
- **WHEN** alguien pulsa «Denegar» y no escribe nada
- **THEN** no se hace nada, y lee que tiene que decir por qué

#### Scenario: Se ha equivocado

- **GIVEN** una solicitud denegada
- **WHEN** alguien la vuelve a revisar y la acepta
- **THEN** está aceptada, y se sigue leyendo que estuvo denegada y por qué

### Requirement: Saber qué se ha hecho con una solicitud

De cada cambio de estado se debe (MUST) guardar quién lo hizo, cuándo y qué escribió. Quien ve las respuestas debe (MUST) leerlo al abrir la solicitud, y saber qué comentarios no lee quien la envió.

#### Scenario: La revisan dos personas

- **GIVEN** una solicitud que una persona puso en revisión y otra ha aceptado
- **WHEN** alguien la abre
- **THEN** lee los dos cambios, con el nombre de cada una y la fecha

### Requirement: Dos personas con la misma solicitud

Si una solicitud ya no está como la veía quien la resuelve, no se debe (MUST NOT) hacer nada, y se le debe (MUST) decir en qué está ahora, sin perder lo que había escrito.

#### Scenario: Otra persona ha ido más rápido

- **GIVEN** dos personas que miran la misma solicitud, y una la acepta
- **WHEN** la otra la deniega
- **THEN** sigue aceptada, y la segunda lee que ha cambiado y conserva su motivo

#### Scenario: La ha cambiado quien la envió

- **GIVEN** alguien que lee una solicitud recibida
- **WHEN** quien la envió la cambia, y después se acepta lo que se estaba leyendo
- **THEN** no se acepta, y se ve lo que pone ahora

### Requirement: Ver las que faltan por revisar

En la tabla de una solicitud se debe (MUST) leer en qué está cada envío y cuántos hay en cada estado. Se debe (MUST) poder ver sólo los de uno, ordenarlos por su estado y, desde uno, pasar al siguiente por revisar.

#### Scenario: De una en una

- **GIVEN** tres solicitudes recibidas
- **WHEN** alguien resuelve la primera y pulsa «Siguiente por revisar»
- **THEN** se abre otra de las que faltan, sin volver a la tabla

#### Scenario: No queda ninguna de ese estado

- **GIVEN** una tabla en la que se ven sólo las recibidas
- **WHEN** ya no hay ninguna
- **THEN** lo dice, y se pueden ver todas

### Requirement: Avisar de que hay novedades

Al aceptar, denegar o volver a revisar una solicitud se debe (MUST) poder avisar por correo a quien la envió: al de su cuenta, si está comprobado, o al que escribió. El correo no debe (MUST NOT) decir qué se ha decidido, ni por qué, ni quién lo ha hecho. Si se contesta, debe (MUST) llegar al contacto del formulario o, si ya se han escrito y hay un buzón, a su solicitud.

#### Scenario: Se deniega una reserva

- **GIVEN** una solicitud de alguien que escribió su correo
- **WHEN** quien la revisa la deniega y deja marcado «Avisar por correo»
- **THEN** le llega un correo que dice que hay novedades, con un enlace para leerlas, y queda apuntado que se avisó

#### Scenario: Se ha resuelto hablando

- **GIVEN** una solicitud que se acepta con la persona delante
- **WHEN** quien la revisa desmarca «Avisar por correo»
- **THEN** no le llega ninguno

#### Scenario: Cambia antes de que salga el correo

- **GIVEN** una solicitud que se acaba de denegar por error
- **WHEN** se vuelve a revisar y se acepta antes de que salga el primer correo
- **THEN** le llega uno solo

#### Scenario: No hay a dónde escribir

- **GIVEN** una solicitud enviada sin cuenta y sin escribir ningún correo
- **WHEN** quien la revisa la acepta
- **THEN** no se le ofrece avisar, y lee que quien la envió lo verá con su enlace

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

### Requirement: Una solicitud retirada

Una solicitud que ha retirado quien la envió no debe (MUST NOT) estar entre las que faltan por revisar. Quien ve las respuestas debe (MUST) leer cuándo se retiró y lo que se explica, y poder volver a revisarla. Nadie debe (MUST NOT) poder retirarla por quien la envió.

#### Scenario: La estaban revisando

- **GIVEN** alguien que tiene abierta una solicitud en revisión
- **WHEN** quien la envió la retira, y después pulsa «Aceptar»
- **THEN** no se acepta, y lee que está retirada

#### Scenario: Se arrepiente

- **GIVEN** una solicitud retirada
- **WHEN** quien la envió pide que la revisen, y quien la revisa pulsa «Volver a revisarla»
- **THEN** está en revisión, y es otra vez de las que faltan

### Requirement: Lo que falta en todos los formularios

Quien puede ver las respuestas de alguna solicitud debe (MUST) tener en una página las que faltan por revisar o por contestar en todas, primero las que llevan más tiempo esperando. De cada una debe (MUST) leer de qué formulario es, quién la envió si se sabe, cuándo llegó, en qué está y quién se ocupa. Debe (MUST) poder ver sólo las de un formulario. No deben (MUST NOT) salir las de un formulario cuyas respuestas no puede ver.

#### Scenario: Atiende tres formularios

- **GIVEN** tres solicitudes sin revisar, de tres formularios distintos
- **WHEN** alguien que los atiende abre «Por revisar»
- **THEN** están las tres, y la primera es la que llegó antes

#### Scenario: Esperan a que se corrijan

- **GIVEN** una solicitud que alguien tiene que corregir, con cinco días por delante
- **WHEN** quien se lo pidió abre «Por revisar»
- **THEN** no está en la lista, y debajo lee que hay una más que espera
- **AND** vuelve a estar cuando la corrige o se acaba el plazo

#### Scenario: Acaba con las de un formulario

- **GIVEN** que ha resuelto la última de un formulario y queda una en otro
- **WHEN** mira qué puede hacer
- **THEN** hay un botón que lleva a las de los demás formularios

### Requirement: Saber que hay algo por revisar

La cabecera de todas las páginas debe (MUST) decir cuántas solicitudes faltan por revisar, a quien pueda ver las de algún formulario. «Mis formularios» debe (MUST) decir cuántas en cada uno. A quien no tenga ninguno no le debe (MUST NOT) salir nada.

#### Scenario: No ha mirado el correo

- **GIVEN** dos solicitudes que llegaron ayer
- **WHEN** quien las atiende entra a otra cosa
- **THEN** lee arriba que tiene dos por revisar

### Requirement: Estados con el nombre que les pone el formulario

Quien edita una solicitud debe (MUST) poder poner otro nombre a «En revisión», «Aceptada» y «Denegada», tener varios estados en el lugar de cada uno y decir qué significan. Con cada uno debe (MUST) pasar lo mismo que con el de siempre del que sale. «Recibida», «Por corregir» y «Retirada» no cambian.

#### Scenario: Se concede una parte

- **GIVEN** una solicitud en la que se acepta de dos maneras, «Concedida» y «Concedida en parte»
- **WHEN** alguien pulsa «Aceptar» y elige la segunda
- **THEN** está concedida en parte, deja de faltar por revisar, y se puede ver sólo las que están así

#### Scenario: Espera un informe

- **GIVEN** dos estados en el lugar de «En revisión», «Pendiente de informe» y «En la comisión»
- **WHEN** alguien pasa una solicitud del primero al segundo
- **THEN** sigue faltando por revisar, y queda apuntado quién lo hizo y cuándo

#### Scenario: Otra manera de denegar

- **GIVEN** un estado «Fuera de plazo» en el lugar de «Denegada»
- **WHEN** alguien pone una solicitud en él sin decir por qué
- **THEN** no se hace nada, y lee que tiene que decir por qué

### Requirement: Cambiar los estados de un formulario publicado

Si cambia el nombre de un estado, las solicitudes que ya estaban en él deben (MUST) llamarse como ahora. Si se quita, las que están en él deben (MUST) conservarlo con el nombre que tenía, se deben (MUST) poder ver aparte y se deben (MUST) poder pasar a los que hay ahora.

#### Scenario: «Aceptada» pasa a ser «Concedida»

- **GIVEN** una solicitud aceptada
- **WHEN** se publica el formulario con ese estado llamado «Concedida»
- **THEN** la que ya estaba aceptada pone «Concedida»

#### Scenario: Se quita un estado que se usa

- **GIVEN** una solicitud «En la comisión»
- **WHEN** se publica el formulario sin ese estado
- **THEN** sigue poniendo «En la comisión», y se puede aceptar o denegar
- **AND** ninguna otra se puede poner en él

### Requirement: Lo que hace falta para llegar a un estado

Una solicitud no debe (MUST NOT) pasar a un estado si falta por rellenar alguna pregunta de la unidad que le hace falta. Quien la quiere pasar debe (MUST) verlas al hacerlo, también las que ya tienen respuesta, y poder rellenarlas ahí mismo. Una que no se ve con lo que se respondió no hace falta.

#### Scenario: Aceptar sin decir cuánto

- **GIVEN** una solicitud en la que «Importe concedido» hace falta para aceptarla, y está en blanco
- **WHEN** alguien pulsa «Aceptar» y confirma
- **THEN** no se acepta, y se le pide el importe en esa misma ventana

#### Scenario: Para denegarla no hace falta

- **GIVEN** la misma solicitud
- **WHEN** alguien la deniega y escribe por qué
- **THEN** está denegada, sin ningún importe

#### Scenario: La pregunta se publica después

- **GIVEN** una solicitud ya aceptada
- **WHEN** se publica una pregunta nueva que hace falta para aceptarlas
- **THEN** sigue aceptada, y la pregunta está sin responder

#### Scenario: Aceptar mientras se guarda

- **GIVEN** alguien que acaba de escribir el importe y ha pulsado «Guardar»
- **WHEN** pulsa «Aceptar» antes de que se haya guardado
- **THEN** se abre la ventana de aceptar en cuanto se guarda, con ese importe

### Requirement: Corregir un dato de una solicitud

Quien revisa una solicitud debe (MUST) poder cambiar lo que se respondió, salvo los ficheros y los textos aceptados. Debe (MUST) decir por qué, y ver antes qué ponía y qué va a poner. Lo nuevo debe (MUST) cumplir lo que pide el formulario; lo que ya estaba mal se puede quedar como estaba. No se debe (MUST NOT) poder mientras está por corregir ni si se ha retirado.

#### Scenario: Una errata

- **GIVEN** una solicitud en la que pone 12 noches, y eran 2
- **WHEN** alguien lo cambia y escribe por qué
- **THEN** pone 2, lo que se calcula con ello también cambia, y la solicitud sigue en el mismo estado

#### Scenario: La errata está en el correo

- **GIVEN** una solicitud enviada sin cuenta, con un correo mal escrito
- **WHEN** alguien lo corrige y deja marcado «Avisar por correo»
- **THEN** el aviso llega a la dirección corregida, y no dice qué ha cambiado

#### Scenario: Otra persona la ha cambiado mientras tanto

- **GIVEN** dos personas que corrigen la misma solicitud
- **WHEN** la segunda guarda lo suyo sin haber visto lo de la primera
- **THEN** no se guarda, se le dice, y lo que había escrito sigue ahí

#### Scenario: Deja de ser de las que puede ver

- **GIVEN** alguien que sólo ve las solicitudes de Derecho
- **WHEN** corrige la facultad de una, y pone Medicina
- **THEN** se guarda, y vuelve a la tabla, donde se le dice que ya no la puede ver

### Requirement: Volver a poner lo que había

De cada corrección debe (MUST) quedar quién la hizo, cuándo, por qué, qué ponía antes y qué pone después. Desde ahí se debe (MUST) poder volver a poner lo de antes, también cuando corrigió quien la envió. Eso es otra corrección, con su motivo.

#### Scenario: No era una errata

- **GIVEN** una solicitud en la que se han cambiado 12 noches por 2
- **WHEN** alguien pulsa «Volver a poner lo de antes» y lo confirma
- **THEN** pone 12 otra vez, y quedan apuntadas las dos correcciones

### Requirement: Otras solicitudes de la misma persona

Al abrir una solicitud se debe (MUST) saber qué otras ha enviado a ese formulario la misma persona, por su cuenta o por su correo, y en qué está cada una. Quien sólo ve una parte no debe (MUST NOT) saber que hay otras fuera de ella.

#### Scenario: Ya había pedido otra

- **GIVEN** una persona a la que le denegaron una ayuda, y que ha pedido otra
- **WHEN** alguien abre la nueva
- **THEN** lee el número de la anterior y que está denegada, y la puede abrir

#### Scenario: La otra es de otro centro

- **GIVEN** una persona que sólo revisa las de Derecho
- **WHEN** abre una de alguien que también envió otra a Artes
- **THEN** no hay nada que diga que existe

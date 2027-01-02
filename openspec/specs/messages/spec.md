# messages Specification

## Purpose

Que quien revisa una solicitud y quien la envió se entiendan sin salir de ella.

## Requirements

### Requirement: Escribir a quien envió una solicitud

Quien ve la respuesta debe (MUST) poder escribir a quien envió una solicitud, sin cambiar en qué está. Si se sabe su dirección le debe (MUST) llegar por correo todo lo escrito, y siempre lo debe (MUST) poder leer en la página de su solicitud. Antes de enviarlo se debe (MUST) decir de qué manera lo recibe. No se le debe (MUST NOT) decir quién lo ha escrito.

#### Scenario: Falta un papel

- **GIVEN** una solicitud de alguien que escribió su correo
- **WHEN** quien la revisa le pregunta si tiene el certificado
- **THEN** le llega la pregunta por correo, firmada por la unidad, y está también al abrir su solicitud
- **AND** la solicitud sigue en el mismo estado

#### Scenario: No se sabe su correo

- **GIVEN** una solicitud de alguien que no escribió ningún correo, y que se puede abrir con un enlace
- **WHEN** quien la revisa va a escribirle
- **THEN** lee que sólo lo verá si vuelve a abrir ese enlace

#### Scenario: La dirección no existe

- **GIVEN** un mensaje que el servidor de correo no acepta
- **WHEN** quien lo escribió abre la solicitud
- **THEN** lee que no le ha llegado, y por qué

### Requirement: Contestar en la página de la solicitud

Quien envió una solicitud debe (MUST) poder contestar en su página, con su cuenta o con su enlace, cuando la unidad ya le ha escrito o si la empezó con un correo. Si no, no debe (MUST NOT) poder escribir, y debe (MUST) seguir leyendo a quién preguntar.

#### Scenario: Contesta con su enlace

- **GIVEN** una persona sin cuenta a la que han escrito
- **WHEN** abre el enlace de su solicitud y contesta
- **THEN** quien la revisa lo lee en la solicitud

#### Scenario: Nadie le ha escrito

- **GIVEN** una solicitud que llegó por el formulario, sin ningún mensaje
- **WHEN** la abre quien la envió
- **THEN** no hay dónde escribir, y lee el contacto del formulario

### Requirement: Contestar al correo

Si la instalación tiene un buzón, lo que se conteste a un correo sobre una solicitud debe (MUST) ser un mensaje de ésa, con lo que traiga, y no otra solicitud. Si llega desde una dirección que no es la que se conoce se debe (MUST) decir cuál es, y que nadie ha comprobado de quién. Con la dirección a la que se contesta no se debe (MUST NOT) poder leer la solicitud.

#### Scenario: Manda lo que faltaba

- **GIVEN** una persona a la que le han pedido un certificado
- **WHEN** contesta al correo con el certificado adjunto
- **THEN** está en los mensajes de su solicitud, con el fichero, y no hay otra solicitud

#### Scenario: Escribe otra vez a la dirección del formulario

- **GIVEN** una solicitud que empezó con un correo
- **WHEN** la misma persona contesta a su propio correo, a la dirección del formulario
- **THEN** es un mensaje de su solicitud

#### Scenario: Contesta con otra cuenta

- **GIVEN** un correo sobre una solicitud
- **WHEN** se contesta desde otra dirección
- **THEN** quien la revisa lee el mensaje, desde qué dirección ha llegado y que no se ha comprobado quién es

#### Scenario: La instalación no tiene buzón

- **GIVEN** una instalación que no recibe correos
- **WHEN** llega un mensaje por correo a quien envió una solicitud
- **THEN** no dice que se pueda contestar así, y si lo hace le llega al contacto del formulario

### Requirement: Saber cuáles esperan una contestación

Una solicitud en la que ha escrito quien la envió debe (MUST) verse en la tabla y estar en «Por revisar», aunque esté resuelta, hasta que la unidad conteste o diga que no hace falta.

#### Scenario: Da las gracias

- **GIVEN** una solicitud aceptada en la que quien la envió escribe «gracias»
- **WHEN** quien la revisa dice que no hace falta contestar
- **THEN** sale de «Por revisar», y sigue aceptada

### Requirement: No escribir sin haber leído lo último

Si mientras alguien escribe llega otro mensaje, el suyo no se debe (MUST NOT) enviar sin que lo haya visto, y no debe (MUST NOT) perder lo que llevaba escrito.

#### Scenario: Se cruzan

- **GIVEN** dos personas de la unidad con la misma solicitud abierta
- **WHEN** una envía un mensaje, y después la otra el suyo
- **THEN** la segunda lee el que se ha enviado, y puede enviar el suyo, cambiarlo o dejarlo

### Requirement: Textos guardados para contestar

Donde la unidad escribe a quien envió una solicitud o una duda, debe (MUST) poder usar los textos guardados en ese formulario, y guardar con un nombre el que ha escrito. Usar uno no debe (MUST NOT) borrar lo que ya había ni enviar nada. Los debe (MUST) poder usar quien ve las respuestas, y sólo los debe (MUST) cambiar o quitar quien los guardó o quien edita el formulario.

#### Scenario: Lo de siempre

- **GIVEN** un texto guardado que dice qué documento falta
- **WHEN** quien revisa otra solicitud lo elige, debajo de un saludo que ya ha escrito
- **THEN** está debajo del saludo, y lo puede cambiar antes de enviarlo

#### Scenario: Guardarlo al escribirlo

- **GIVEN** una persona que acaba de escribir un motivo para denegar
- **WHEN** lo guarda con un nombre
- **THEN** las demás que revisan ese formulario lo encuentran al escribir

#### Scenario: El de otra persona

- **GIVEN** un texto que guardó una compañera, y una persona que no edita el formulario
- **WHEN** guarda otro con el mismo nombre
- **THEN** el de la compañera no cambia, y lee que elija otro nombre

#### Scenario: Otro formulario

- **GIVEN** un texto guardado en un formulario
- **WHEN** alguien revisa las solicitudes de otro
- **THEN** no está entre los suyos

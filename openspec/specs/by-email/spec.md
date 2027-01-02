# by-email Specification

## Purpose

Que quien prefiere escribir un correo a rellenar un formulario pueda hacerlo, y que la unidad lo atienda con las demás solicitudes.

## Requirements

### Requirement: Cada correo es una solicitud

Si quien edita una solicitud lo ha elegido, cada correo nuevo que llegue a su dirección debe (MUST) ser un envío más, en el mismo estado y en la misma tabla que los demás. Lo que contesta a una solicitud no es otra. Se debe (MUST) guardar una sola vez, y ninguno se debe (MUST NOT) perder porque algo falle al recibirlo.

#### Scenario: Alguien escribe a la dirección del formulario

- **GIVEN** una solicitud publicada que recibe correos
- **WHEN** alguien escribe a su dirección
- **THEN** sale en la tabla como recibida, con su nombre, su dirección y lo que ha escrito

#### Scenario: El mismo correo, dos veces

- **GIVEN** un correo que ya es una solicitud
- **WHEN** el servidor lo vuelve a entregar
- **THEN** sigue habiendo una

#### Scenario: La base de datos no contesta

- **GIVEN** un correo que no se ha podido guardar
- **WHEN** la base de datos vuelve a funcionar
- **THEN** se guarda, sin que nadie haga nada

#### Scenario: El formulario está cerrado

- **GIVEN** una solicitud cerrada que recibe correos
- **WHEN** llega uno
- **THEN** es una solicitud más

#### Scenario: Una dirección que no es de ningún formulario

- **GIVEN** un correo a una dirección del buzón que no es la de ningún formulario que los reciba
- **WHEN** llega
- **THEN** queda en una carpeta aparte del buzón, y no se contesta

### Requirement: Qué responde un correo

Quien edita el formulario debe (MUST) poder elegir a qué pregunta va cada parte del correo. Como respuesta debe (MUST) ir sólo lo que se ha escrito esa vez, sin lo que se citaba ni la firma. Lo que no valga para una pregunta debe (MUST) quedar sin responder, y todo se debe (MUST) poder leer en el correo.

#### Scenario: Alguien contesta a otro correo

- **GIVEN** un correo que cita debajo otro de la unidad
- **WHEN** llega
- **THEN** la respuesta lleva lo que se ha escrito encima, y la cita se lee en el correo

#### Scenario: Faltan respuestas obligatorias

- **GIVEN** un formulario con preguntas obligatorias que no salen de un correo
- **WHEN** llega uno
- **THEN** quedan sin responder, y quien la revisa las puede completar o pedir

#### Scenario: Un fichero que la pregunta no admite

- **GIVEN** una pregunta que sólo admite documentos PDF
- **WHEN** llega un correo con un PDF y una hoja de cálculo
- **THEN** el PDF es su respuesta, y la hoja de cálculo se descarga junto al correo

### Requirement: Ver el correo que llegó

Quien ve la respuesta debe (MUST) poder leer el correo entero y descargar el original. Debe (MUST) saber que nadie ha comprobado quién lo envió, y qué traía que no está con los demás ficheros. Lo que tenga un virus no se debe (MUST NOT) guardar.

#### Scenario: Traía un programa

- **GIVEN** un correo con un documento y un programa
- **WHEN** quien la revisa abre la solicitud
- **THEN** descarga el documento, y lee cómo se llama el programa, y que sólo está en el original

#### Scenario: Quien ve sólo algunas

- **GIVEN** una persona que sólo ve las solicitudes de su centro
- **WHEN** pide el correo de otra
- **THEN** es como si no existiera

### Requirement: Decir que ha llegado

A quien escribe se le debe (MUST) enviar un correo con el número de su solicitud y el enlace para saber en qué está, en el idioma del formulario.

#### Scenario: Llega el número

- **GIVEN** una persona que ha escrito a la dirección de un formulario
- **WHEN** su correo se guarda
- **THEN** recibe otro con su número y con su enlace

### Requirement: Lo que no es una solicitud queda aparte

Lo que escribe un programa, los correos devueltos, los boletines y el correo no deseado no deben (MUST NOT) ser envíos ni contestarse. Quien ve las respuestas debe (MUST) poder leerlos durante 30 días, con el motivo, y convertir cualquiera en solicitud o, si contestaba a una, añadirlo a ella.

#### Scenario: Alguien está de vacaciones

- **GIVEN** una respuesta automática a un correo de la unidad
- **WHEN** llega a la dirección del formulario
- **THEN** no sale en la tabla ni se contesta, y está entre los descartados

#### Scenario: Uno que sí lo era

- **GIVEN** un correo descartado que es de una persona
- **WHEN** quien ve las respuestas lo convierte en solicitud
- **THEN** está en la tabla, con la fecha en que llegó

#### Scenario: Dos programas que se contestan

- **GIVEN** una dirección que ya ha enviado 20 correos en una hora
- **WHEN** llega otro suyo
- **THEN** queda entre los descartados, y no se contesta

#### Scenario: Una contestación que parecía automática

- **GIVEN** un correo descartado que contesta a una solicitud
- **WHEN** quien ve las respuestas lo añade a ella
- **THEN** está en sus mensajes, y no hay otra solicitud

### Requirement: Juntar dos solicitudes que son la misma

Una solicitud que es un correo y nada más se debe (MUST) poder juntar con otra del mismo formulario. Lo que decía, sus ficheros, sus mensajes y sus notas deben (MUST) quedar en la otra, y ella deja de existir. Si ya se ha resuelto, corregido o rellenado, o si llegó por el formulario, no se debe (MUST NOT) poder. Se debe (MUST) avisar antes de que no se puede deshacer.

#### Scenario: Escribió otra vez

- **GIVEN** una persona que escribió dos correos por lo mismo
- **WHEN** quien la revisa junta el segundo con la primera solicitud
- **THEN** está entre los mensajes de la primera, con lo que traía, y espera una contestación

#### Scenario: Se acaba de resolver

- **GIVEN** una ventana abierta para juntar una solicitud
- **WHEN** otra persona la acepta antes de que se confirme
- **THEN** no se junta, y se lee que ya se ha hecho algo con ella

#### Scenario: Buscan el número que ya no está

- **GIVEN** una solicitud que se juntó con otra
- **WHEN** alguien busca su número, o contestan a uno de sus correos
- **THEN** sale la otra, y a ella llega la contestación

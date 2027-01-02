# Cambios

## MODIFIED Requirements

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

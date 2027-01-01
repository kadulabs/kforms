# answers Specification

## Purpose

Qué respuesta vale para cada tipo de pregunta, cómo se guarda y qué se le dice a la persona cuando no vale.

## Requirements

### Requirement: Cada tipo de pregunta admite sólo sus respuestas

Los tipos son texto corto o largo, número, fecha, correo, una opción, varias opciones, y sí o no. Una respuesta de otra clase no se debe
(MUST NOT) aceptar.

#### Scenario: Una fecha que no existe

- **WHEN** se responde `2027-02-30` a una pregunta de fecha
- **THEN** no se acepta, y se dice que esa fecha no existe

#### Scenario: Una opción que no está

- **WHEN** se responde con una opción que la pregunta no tiene
- **THEN** no se acepta

#### Scenario: «Otro»

- **GIVEN** una pregunta con una opción que pide escribir cuál
- **WHEN** se elige esa opción y no se escribe nada
- **THEN** no se acepta, y se dice que falta escribir cuál

### Requirement: Restricciones de una pregunta

Una pregunta debe (MUST) poder ser obligatoria, y limitar la longitud de un texto, el valor de un número, sus decimales, una fecha, o cuántas
opciones se eligen. El mensaje de un límite dice cuál es, y la pregunta puede tener el suyo.

#### Scenario: Pasarse de un límite

- **GIVEN** una pregunta que pide un número con máximo 200
- **WHEN** se responde 250
- **THEN** el mensaje es «El máximo es 200.»

#### Scenario: Un mensaje propio

- **GIVEN** la misma pregunta, con el mensaje «Para más de 200 personas, escríbenos.»
- **WHEN** se responde 250
- **THEN** el mensaje es ese

#### Scenario: Una pregunta sin responder

- **WHEN** no se responde una pregunta, o sólo se escriben espacios
- **THEN** no se acepta si es obligatoria, y se acepta si no lo es

### Requirement: El mismo resultado en el navegador y en el servidor

La comprobación debe (MUST) ser la misma función en los dos sitios, y debe (MUST) devolver la respuesta tal como se guarda: sin espacios
alrededor, sin caracteres de control y con los acentos escritos siempre igual.

#### Scenario: Un texto con espacios

- **WHEN** se responde «  Muestra de cortos  »
- **THEN** se guarda «Muestra de cortos»

#### Scenario: Una página, y después el formulario entero

- **GIVEN** un formulario de varias páginas
- **WHEN** se comprueba sólo una
- **THEN** se dicen sólo los problemas de sus preguntas, en el orden en que aparecen

#### Scenario: Una pregunta que no es del formulario

- **WHEN** llega una respuesta a una pregunta que no existe
- **THEN** no se acepta, y nunca se guarda

### Requirement: Un problema no repite lo que se ha escrito

Lo que dice que una respuesta no vale no debe (MUST NOT) contener la respuesta.

#### Scenario: Un correo mal escrito

- **WHEN** se responde `ana.example.org` a una pregunta de correo
- **THEN** ni el problema ni su mensaje contienen ese texto

### Requirement: Opciones que no pueden ir juntas

Una respuesta con «Ninguna de las anteriores» o «Todas las anteriores» y otra opción más no debe (MUST NOT) valer. Sola, debe (MUST) valer aunque la pregunta pida un mínimo mayor.

#### Scenario: Llega con otra

- **WHEN** un programa envía «Ninguna de las anteriores» junto con otra opción
- **THEN** la respuesta se rechaza, y se dice qué pregunta es

#### Scenario: Se piden al menos dos

- **GIVEN** una pregunta en la que hay que marcar al menos dos
- **WHEN** alguien marca sólo «Ninguna de las anteriores»
- **THEN** la respuesta vale

### Requirement: Una valoración es uno de sus niveles

La respuesta a una valoración o a una recomendación debe (MUST) ser un número entero, y uno de los que se pueden marcar.

#### Scenario: Un nivel que no está

- **GIVEN** una valoración de cinco niveles
- **WHEN** un programa envía un 6, o un 3,5
- **THEN** la respuesta se rechaza, y se dice qué pregunta es

#### Scenario: Un cero en una recomendación

- **GIVEN** una recomendación obligatoria
- **WHEN** alguien marca el 0
- **THEN** cuenta como respondida

### Requirement: Una opción en cada fila

La respuesta a una escala debe (MUST) tener una de sus opciones en cada fila respondida. Si la pregunta es obligatoria, deben (MUST) estar respondidas todas las filas.

#### Scenario: Falta una fila

- **GIVEN** una escala obligatoria de cuatro filas
- **WHEN** alguien responde tres
- **THEN** no puede seguir, y se dice cuál falta

#### Scenario: No es obligatoria

- **GIVEN** una escala que no es obligatoria
- **WHEN** alguien responde sólo una fila
- **THEN** la respuesta vale

### Requirement: Un orden es de todas las opciones

La respuesta a una pregunta de ordenar debe (MUST) tener todas sus opciones, cada una una vez.

#### Scenario: Llega sin una

- **WHEN** un programa envía un orden al que le falta una opción
- **THEN** la respuesta se rechaza, y se dice qué pregunta es

### Requirement: Sólo cuenta lo que aparece

Lo que no aparece con las respuestas de una persona no se debe (MUST NOT) comprobar ni guardar, aunque sea obligatorio o llegue en la petición.

#### Scenario: Una obligatoria que no aparece

- **GIVEN** una pregunta obligatoria que sólo aparece si se ha marcado «Sí»
- **WHEN** alguien marca «No» y envía
- **THEN** se admite sin ella

#### Scenario: Cambia de idea después de escribir

- **GIVEN** alguien que ha escrito algo en una pregunta que ya no le aparece
- **WHEN** envía
- **THEN** eso no se guarda

### Requirement: Datos que se comprueban solos

Hay preguntas de teléfono, de página web, de documento de identidad, de código postal y de cuenta bancaria. Se debe (MUST) comprobar que lo respondido sea posible, y no sólo su forma: la letra del documento y los dígitos de control del IBAN. Se deben (MUST) admitir con espacios, puntos, guiones y minúsculas, y guardar siempre igual.

#### Scenario: Cada cual lo escribe a su manera

- **WHEN** se responde `12.345.678-z` a una pregunta de documento de identidad
- **THEN** se guarda `12345678Z`

#### Scenario: Una letra que no corresponde

- **WHEN** se responde `12345678A` a esa pregunta
- **THEN** no se acepta, y se dice que esa letra no es la de ese número

#### Scenario: Una cifra cambiada en una cuenta

- **WHEN** se responde `ES91 2100 0418 4502 0005 1333` a una pregunta de cuenta bancaria
- **THEN** no se acepta, y se dice que ese IBAN no es correcto

#### Scenario: Un teléfono de otro país

- **WHEN** se responde `00351 912 345 678` a una pregunta de teléfono
- **THEN** se guarda `+351912345678`

#### Scenario: Leerlo y descargarlo

- **GIVEN** una respuesta con el teléfono `600123456`
- **WHEN** alguien la lee, y después la descarga
- **THEN** la lee en grupos, `600 123 456`, y en la hoja va sin espacios

#### Scenario: Un pasaporte

- **GIVEN** una pregunta de documento de identidad que admite un pasaporte
- **WHEN** se responde `XDA123456`
- **THEN** se acepta

### Requirement: Una hora del día

Una pregunta de hora debe (MUST) admitir una hora de 00:00 a 23:59, y poder decir desde cuál y hasta cuál. Se debe (MUST) guardar siempre con dos cifras en la hora y en los minutos, sin zona horaria.

#### Scenario: Con una sola cifra

- **WHEN** se responde `9:30` a una pregunta de hora
- **THEN** se guarda `09:30`

#### Scenario: Demasiado tarde

- **GIVEN** una pregunta que admite de 09:00 a 18:30
- **WHEN** se responde `19:00`
- **THEN** el mensaje es «La hora máxima es 18:30.»

#### Scenario: Una hora que no existe

- **WHEN** se responde `24:10`
- **THEN** no se acepta

### Requirement: De qué es un número

Una pregunta de número debe (MUST) poder decir de qué es, con un texto corto que se lee detrás del número en los mensajes y en las respuestas. Ese texto no debe (MUST NOT) formar parte de la respuesta, que es un número.

#### Scenario: Pasarse de un importe

- **GIVEN** una pregunta en euros con máximo 3000
- **WHEN** se responde 3500
- **THEN** el mensaje es «El máximo es 3000 €.»

#### Scenario: Leer un importe con céntimos

- **GIVEN** una respuesta de 1200,5 a esa pregunta
- **WHEN** alguien la lee
- **THEN** pone «1200,50 €»

### Requirement: Aceptar un texto

Una pregunta para aceptar un texto sólo debe (MUST) tener una respuesta: aceptado. Sin marcar la casilla no se debe (MUST NOT) guardar nada. Si es obligatoria, sin aceptarlo no se debe (MUST NOT) admitir el envío.

#### Scenario: Enviar sin aceptar las bases

- **GIVEN** una pregunta obligatoria para aceptar unas bases
- **WHEN** alguien envía sin marcarla
- **THEN** el mensaje es «Para enviar el formulario, marca esta casilla.»

#### Scenario: Lo que es optativo

- **GIVEN** una que no es obligatoria, «Podéis publicar fotos en las que salgo»
- **WHEN** alguien envía sin marcarla
- **THEN** el envío se admite, y esa pregunta queda sin responder

### Requirement: Cómo tiene que ser un texto

Una pregunta de texto debe (MUST) poder admitir sólo cifras, o sólo lo que empieza por unos textos, acaba en ellos, los lleva o no los lleva. Una de correo debe (MUST) poder decir en qué acaba. Deben (MUST) dar igual las mayúsculas. El mensaje debe (MUST) decir cómo tiene que ser.

#### Scenario: Un correo de otro sitio

- **GIVEN** una pregunta de correo que tiene que acabar en `example.org`
- **WHEN** alguien escribe `ana@another-example.org`
- **THEN** no se admite, y lee que tiene que acabar en «example.org»

#### Scenario: Un número escrito en grupos

- **GIVEN** una pregunta que sólo admite cifras, nueve exactamente
- **WHEN** alguien escribe `001 234 567`
- **THEN** se admite, y se guarda `001234567`

#### Scenario: Una respuesta correcta que no se puede escribir

- **GIVEN** un cuestionario con una pregunta que sólo admite cifras, y cuya respuesta correcta es «cuatro»
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y se dice qué pregunta es

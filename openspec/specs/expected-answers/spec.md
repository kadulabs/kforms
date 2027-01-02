# expected-answers Specification

## Purpose

Que quien espera una respuesta de cada cosa de una lista, como los grupos de un centro, sepa cuáles han llegado y cuáles faltan.

## Requirements

### Requirement: Decir qué se espera

Quien edita debe (MUST) poder marcar, en una pregunta de una opción o de varias, que se espera una respuesta de cada opción. Las que piden escribir cuál, y «Ninguna» o «Todas las anteriores», no se deben (MUST NOT) esperar.

#### Scenario: Un delegado de cada grupo

- **GIVEN** una pregunta con cinco grupos y «Otro»
- **WHEN** quien la edita marca «Esperar una respuesta de cada opción» y publica
- **THEN** en las respuestas aparece «Qué falta», y faltan cinco

### Requirement: Admitir sólo una de cada

Se debe (MUST) poder admitir sólo una respuesta de cada opción. La que ya ha llegado debe (MUST) decirlo a quien responde y no poderse elegir, y el servidor lo debe (MUST) comprobar al recibir cada envío.

#### Scenario: Un grupo que ya ha respondido

- **GIVEN** un formulario que admite una respuesta de cada grupo, y un grupo que ya ha respondido
- **WHEN** alguien abre el formulario
- **THEN** lee «Ya hay respuesta» junto a ese grupo, y no lo puede elegir

#### Scenario: Dos personas del mismo grupo a la vez

- **GIVEN** un grupo que no ha respondido
- **WHEN** dos personas lo eligen y envían a la vez
- **THEN** sólo se acepta un envío, y la otra persona puede elegir otro sin perder lo que ha escrito

#### Scenario: Han llegado todas

- **GIVEN** un formulario en el que ya ha llegado una respuesta de cada opción
- **WHEN** alguien lo abre
- **THEN** lee que ya han llegado todas las respuestas, sin ver las preguntas

### Requirement: Ver lo que ha llegado y lo que falta

Quien ve todas las respuestas debe (MUST) poder ver cuántas han llegado y cuántas faltan, y cuáles son. Si las opciones dependen de otra pregunta, deben (MUST) ir juntas por su respuesta, con cuántas han llegado en cada grupo. Cuenta la lista de la última versión publicada.

#### Scenario: Por titulaciones

- **GIVEN** tres grupos de Derecho, de los que ha respondido uno
- **WHEN** quien gestiona abre «Qué falta»
- **THEN** lee «Derecho» con «1 de 3», y debajo los dos que faltan

#### Scenario: Leer la que ha llegado

- **GIVEN** un grupo que ha respondido
- **WHEN** quien gestiona pulsa «Han llegado»
- **THEN** ve cuándo llegó, y un enlace para leerla

#### Scenario: Se añade un grupo

- **GIVEN** un formulario al que no le falta ninguna
- **WHEN** quien lo edita añade una opción y publica
- **THEN** falta una

### Requirement: Lo que deja de contar

Una respuesta que se elimina, una solicitud que se deniega y una que se retira no deben (MUST NOT) contar como que han llegado.

#### Scenario: Se deniega

- **GIVEN** un departamento cuya única solicitud estaba pendiente
- **WHEN** quien la revisa la deniega
- **THEN** ese departamento vuelve a faltar

### Requirement: Decir que no hace falta

Quien ve todas las respuestas debe (MUST) poder marcar que una o varias no hacen falta, diciendo por qué, y volver atrás. Lo que no hace falta no debe (MUST NOT) contar entre lo que falta, y quien mira la lista debe (MUST) leer el porqué, quién lo dijo y cuándo.

#### Scenario: Una asignatura que no se da

- **GIVEN** una asignatura que falta
- **WHEN** quien gestiona la marca, pulsa «No hace falta» y escribe «Este año no se da»
- **THEN** falta una menos, y en «No hace falta» se lee el porqué

#### Scenario: Sin decir por qué

- **GIVEN** una asignatura marcada
- **WHEN** quien gestiona pulsa «No hace falta» y no escribe nada
- **THEN** se le pide que lo escriba, y no se guarda

#### Scenario: Llega de todas formas

- **GIVEN** una asignatura que no hacía falta
- **WHEN** llega una respuesta que la elige
- **THEN** cuenta como que ha llegado

### Requirement: Lo que no está en la lista

Si hay respuestas que dicen algo que no está en la lista, la página debe (MUST) decir cuántas son y qué dicen, con un enlace a cada una.

#### Scenario: Con otro nombre

- **GIVEN** alguien que ha elegido «Otro» y ha escrito «Erasmus»
- **WHEN** quien gestiona abre «Qué falta»
- **THEN** lee que hay una respuesta que no está en la lista, y «Otro: Erasmus»

### Requirement: Descargar la lista

La lista se debe (MUST) poder descargar en una hoja de cálculo, con una fila por cada cosa que se espera, si ha llegado, cuándo y cuántas veces.

#### Scenario: Para enviarla a quien coordina

- **GIVEN** cinco grupos, de los que faltan tres
- **WHEN** quien gestiona pulsa «Descargar»
- **THEN** la hoja tiene cinco filas, y en tres pone «Falta»

### Requirement: Quién ve lo que falta

Quien sólo ve algunas respuestas de un formulario no debe (MUST NOT) ver qué ha llegado y qué falta.

#### Scenario: Sólo las de una titulación

- **GIVEN** alguien que sólo ve las respuestas de Derecho
- **WHEN** abre las respuestas
- **THEN** no tiene «Qué falta», y su dirección no le enseña nada

### Requirement: Decir quién se encarga

Quien ve todas las respuestas debe (MUST) poder apuntar el correo de quien se encarga de una o de varias de las que se esperan, hasta cinco personas en cada una, y deshacerlo. No hace falta que tengan cuenta, y no se les debe (MUST NOT) escribir por apuntarlas.

#### Scenario: Dos grupos de la misma persona

- **GIVEN** dos grupos que faltan
- **WHEN** quien gestiona los marca, pulsa «Poner responsable» y escribe un correo
- **THEN** ese correo se lee junto a los dos

#### Scenario: Un correo mal escrito

- **GIVEN** un grupo que falta
- **WHEN** quien gestiona escribe «ana@»
- **THEN** lee que no es un correo, y no se guarda

#### Scenario: Ya no se encarga nadie

- **GIVEN** un grupo con responsable
- **WHEN** quien gestiona deja el correo en blanco y guarda
- **THEN** el grupo se queda sin responsable

### Requirement: Pegar la lista de quién se encarga

Se debe (MUST) poder pegar una lista copiada de una hoja de cálculo, con las columnas en cualquier orden. Antes de guardar se debe (MUST) ver qué cambia, cuáles no tienen correo y qué líneas no se entienden, y por qué. Lo que no se entiende no debe (MUST NOT) impedir guardar lo demás.

#### Scenario: Una línea de un grupo que no existe

- **GIVEN** una lista de tres líneas, en la que una dice un grupo que no está en el formulario
- **WHEN** quien gestiona la pega
- **THEN** ve los dos cambios, y que esa línea no está en la lista
- **AND** al guardar se guardan los dos

#### Scenario: La hoja que se ha descargado

- **GIVEN** la hoja descargada de «Qué falta», con la columna «Responsable» rellena en algunas filas
- **WHEN** quien gestiona la pega entera
- **THEN** esas cambian, y las demás se quedan como están

#### Scenario: El mismo nombre en dos titulaciones

- **GIVEN** dos opciones que se llaman «Primer curso», una de Derecho y otra de Física
- **WHEN** se pega una línea con «Derecho», «Primer curso» y un correo
- **THEN** cambia la de Derecho

### Requirement: Las que no son de nadie

Cuando alguna tenga responsable, la página debe (MUST) decir cuántas de las que faltan no lo tienen, y cuáles son.

#### Scenario: Una sin responsable

- **GIVEN** tres grupos que faltan, dos de ellos con responsable
- **WHEN** quien gestiona pulsa «Sin responsable»
- **THEN** ve sólo el tercero

### Requirement: Quién lee los correos de quien se encarga

Los correos de quienes se encargan sólo los debe (MUST) leer quien ve todas las respuestas. No deben (MUST NOT) ir en la definición del formulario ni en sus copias.

#### Scenario: Quien responde

- **GIVEN** un formulario con responsables
- **WHEN** alguien lo abre para responder
- **THEN** en lo que recibe su navegador no hay ningún correo de ellos

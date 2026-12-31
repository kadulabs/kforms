# correcting Specification

## Purpose

Que quien recibe las respuestas de un cuestionario corrija lo que no se corrige solo, y sepa la nota de cada persona.

## Requirements

### Requirement: Ver la nota de cada persona

En la tabla de respuestas de un cuestionario se debe (MUST) leer la nota de cada persona y, en cada pregunta con puntos, si está acertada, en parte, no acertada o por corregir. Mientras falte algo por corregir, la nota debe (MUST) decir que es por ahora. Se debe (MUST) poder ordenar por la nota.

#### Scenario: No todas las personas tienen las mismas preguntas

- **GIVEN** un cuestionario en el que una persona ha respondido preguntas que suman 10 puntos, y otra, preguntas que suman 5
- **WHEN** alguien ordena por la nota
- **THEN** quien tiene 4 de 5 va antes que quien tiene 6 de 10

### Requirement: Ver sólo lo que falta por corregir

Si una persona corrige alguna pregunta, o las notas se publican más adelante, se debe (MUST) decir cuántas respuestas faltan por corregir, cuántas están corregidas sin publicar su nota y cuántas con ella publicada, y se debe (MUST) poder ver sólo unas u otras. En cada una se debe (MUST) leer cuántas preguntas le faltan.

#### Scenario: Se corrige la última

- **GIVEN** una tabla en la que se ven sólo las que faltan, y queda una
- **WHEN** alguien la corrige y vuelve a la tabla
- **THEN** lee que no queda ninguna por corregir, y puede verlas todas

### Requirement: Poner los puntos

Quien ve las respuestas de un cuestionario debe (MUST) poder poner los puntos de cada pregunta, de 0 a los que vale y con dos decimales como mucho, también en las que se corrigen solas y en las que están sin responder. Esos puntos deben (MUST) contar en lugar de los que tendría sola. Se deben (MUST) guardar sin pulsar ningún botón.

#### Scenario: Una respuesta buena que no estaba prevista

- **GIVEN** una pregunta que se corrige sola, con 0 puntos
- **WHEN** alguien le pone la mitad
- **THEN** la nota cuenta esa mitad, se lee quién lo ha cambiado y que antes tenía 0, y se puede volver a 0

#### Scenario: Más de los que vale

- **WHEN** alguien escribe 2 puntos en una pregunta que vale 1
- **THEN** lee entre qué números tiene que estar, y la nota sigue como estaba

#### Scenario: Sin conexión

- **WHEN** no se pueden guardar los puntos que alguien ha puesto
- **THEN** lo lee junto a la nota, y puede probar otra vez sin volver a escribirlos

### Requirement: Comentar lo que se corrige

Quien corrige debe (MUST) poder escribir un comentario en cada pregunta con puntos, y otro de todo el cuestionario. Si en la pregunta se escribió qué mirar al corregirla, debe (MUST) leerlo junto a la respuesta.

#### Scenario: Dice por qué

- **WHEN** alguien pone la mitad de los puntos y escribe por qué
- **THEN** al volver a abrir esa respuesta, quien corrige lee los dos

### Requirement: Corregir una detrás de otra

Desde una respuesta se debe (MUST) poder pasar a la siguiente que falta por corregir, en el orden de la tabla y sin salir de la búsqueda. Después de la última debe (MUST) ir la primera que quede. Con el teclado, se debe (MUST) poder ir de unos puntos a otros y a la respuesta siguiente.

#### Scenario: Sólo con el teclado

- **GIVEN** alguien que escribe los puntos de la última pregunta de una respuesta
- **WHEN** pulsa Intro dos veces
- **THEN** está en la siguiente respuesta por corregir, con el cursor en los puntos de la primera pregunta que falta

### Requirement: Lo que se cambia después de corregirlo

Si quien respondió cambia lo que envió, las preguntas que ha cambiado deben (MUST) perder los puntos y el comentario que les hubiera puesto una persona. Las demás deben (MUST) conservarlos.

#### Scenario: Cambia un texto ya corregido

- **GIVEN** una respuesta con dos preguntas corregidas a mano
- **WHEN** quien la envió cambia una de las dos
- **THEN** ésa vuelve a estar por corregir, y la otra tiene los puntos que tenía

### Requirement: Publicar las notas

Quien edita un cuestionario debe (MUST) poder publicar la nota de una persona, de las que elija o de todas las que se ven en la tabla. Antes de hacerlo debe (MUST) leer cuántas son y qué verá cada persona. Las que faltan por corregir no se deben (MUST NOT) publicar. Quien sólo ve las respuestas no debe (MUST NOT) poder publicarlas.

#### Scenario: Faltan dos por corregir

- **GIVEN** un cuestionario con seis respuestas, y dos por corregir
- **WHEN** quien lo edita pulsa «Publicar las notas» y lo confirma
- **THEN** se publican cuatro, y antes ha leído que las otras dos no

#### Scenario: Sólo las de un grupo

- **GIVEN** una tabla en la que alguien ha buscado «Grupo B»
- **WHEN** publica las notas
- **THEN** se publican las de lo que ha encontrado, y las demás siguen como estaban

### Requirement: Cambiar una nota ya publicada

Lo que se cambia en una respuesta con la nota publicada se debe (MUST) ver en el momento, y quien corrige lo debe (MUST) leer antes de hacerlo. Se debe (MUST) poder volver a ocultar una nota, y antes leer que puede que ya la hayan leído.

#### Scenario: Tenía razón

- **GIVEN** una persona con la nota publicada, que escribe a quien ha corregido porque falta medio punto
- **WHEN** quien ha corregido le pone ese medio punto
- **THEN** esa persona lee la nota nueva al volver a abrir su envío, sin que nadie publique otra vez

#### Scenario: Se publican por error

- **WHEN** alguien publica todas las notas antes de tiempo y las oculta
- **THEN** quien respondió vuelve a leer que su nota no se ha publicado

### Requirement: Avisar de que ya está la nota

Quien publica las notas debe (MUST) poder elegir si se avisa por correo a cada persona. El correo no debe (MUST NOT) decir la nota ni nada de lo respondido. Con cuenta, debe (MUST) ir a la dirección comprobada de esa cuenta; sin ella, a la que se escribió en la primera pregunta que pide un correo. Si la nota se oculta antes de que salga, no se debe (MUST NOT) enviar.

#### Scenario: Una clase con cuenta

- **GIVEN** cuatro respuestas corregidas de personas que entraron con su cuenta
- **WHEN** quien edita publica las notas con «Decírselo por correo» marcado
- **THEN** cada una recibe un correo que lleva a su envío, y tiene que entrar para leerlo

#### Scenario: Se arrepiente enseguida

- **GIVEN** unas notas recién publicadas, con los correos todavía sin salir
- **WHEN** quien las publicó las oculta
- **THEN** esos correos no se envían

### Requirement: Saber quién no podrá leer su nota

Antes de publicar, quien lo hace debe (MUST) leer cuántas personas no van a poder leer su nota, porque respondieron sin cuenta y sin dejar su correo. Si quita el aviso por correo, debe (MUST) leer cuántas dependen de él para leerla.

#### Scenario: Falta un correo

- **GIVEN** dos respuestas sin cuenta, y sólo una con su correo
- **WHEN** quien edita pulsa «Publicar las notas»
- **THEN** lee que una no la podrá leer nadie

### Requirement: Corregir por pregunta

Quien ve las respuestas de un cuestionario debe (MUST) poder leer seguidas todas las que tiene una pregunta, y poner en cada una sus puntos y un comentario. Debe (MUST) ver qué preguntas hay y cuántas respuestas le faltan a cada una. La que se corrige no debe (MUST NOT) cambiar de sitio ni desaparecer mientras se está en esa pregunta.

#### Scenario: Una pregunta de toda la clase

- **GIVEN** un cuestionario con treinta respuestas a una pregunta abierta, y seis por corregir
- **WHEN** alguien abre **Corregir**
- **THEN** ve esas seis, y al poner los puntos de cada una lee cuántas quedan

#### Scenario: La pregunta ha cambiado

- **GIVEN** un cuestionario en el que ha cambiado la respuesta correcta de una pregunta
- **WHEN** alguien la abre en **Corregir**
- **THEN** cada respuesta está corregida con la versión que se respondió, y las de la anterior lo dicen

### Requirement: Corregir sin saber de quién es

Al corregir por pregunta no se debe (MUST NOT) ver quién ha enviado cada respuesta, ni en el nombre de sus ficheros, hasta que se pida. Su orden no debe (MUST NOT) decir quién las ha enviado ni cuándo, y debe (MUST) ser siempre el mismo.

#### Scenario: Se deja a medias

- **GIVEN** alguien que ha corregido la mitad de las respuestas a una pregunta
- **WHEN** vuelve al día siguiente
- **THEN** cada una tiene el mismo número que tenía, y no ve ningún nombre

#### Scenario: Hace falta saberlo

- **WHEN** quien corrige marca «Ver de quién es cada una»
- **THEN** lee el nombre de cada persona, que lleva a todo lo que respondió, y al pasar a otra pregunta ya no se ve

### Requirement: Ver qué se ha respondido a lo que se corrige solo

En una pregunta que se corrige sola se deben (MUST) ver juntas las respuestas que dicen lo mismo, con cuántas personas las han puesto, separadas en no acertadas, en parte y acertadas. Las que tienen los puntos cambiados a mano deben (MUST) ir aparte.

#### Scenario: Muchas personas fallan igual

- **GIVEN** una pregunta con cuatro personas que han escrito «hoja de seguridad», con mayúsculas o sin ellas
- **WHEN** quien corrige la abre
- **THEN** lee «hoja de seguridad» una sola vez, la primera de las no acertadas, y que son 4 personas

### Requirement: Dar por buena una respuesta que nadie había pensado

En una pregunta de texto que se corrige sola, quien edita el formulario debe (MUST) poder decir que algo que se ha respondido también es correcto. Debe (MUST) valer para todas las personas que han puesto lo mismo, con la versión que sea, y para quien responda después, sin publicar otra vez. Los puntos que ha puesto una persona no deben (MUST NOT) cambiar.

#### Scenario: Cuatro personas lo dicen con otras palabras

- **GIVEN** cuatro personas que han escrito «hoja de seguridad», que no es ninguna de las correctas
- **WHEN** quien edita pulsa **Dar por buena**
- **THEN** las cuatro la tienen acertada, y se lee que sube la nota de 4 personas

#### Scenario: Responde alguien después

- **GIVEN** una respuesta que se ha dado por buena
- **WHEN** otra persona la escribe y envía el cuestionario
- **THEN** la tiene acertada

#### Scenario: Una de ellas ya tenía puntos

- **GIVEN** una persona a la que se le han puesto a mano los puntos de esa pregunta
- **WHEN** se da por buena lo que respondió
- **THEN** conserva los puntos que se le habían puesto

#### Scenario: Quien sólo corrige

- **GIVEN** alguien que puede ver las respuestas, y no editar el formulario
- **WHEN** abre esa pregunta en **Corregir**
- **THEN** ve lo que se ha respondido, y no puede darlo por bueno

### Requirement: Dejar de dar por buena una respuesta

Lo que se ha dado por bueno se debe (MUST) poder quitar, en el momento y más adelante. Entonces debe (MUST) dejar de valer para todas las personas que lo han puesto. Una respuesta que ya era correcta al publicar no se debe (MUST NOT) poder quitar desde aquí.

#### Scenario: Se ha pulsado sin querer

- **GIVEN** una respuesta que se acaba de dar por buena
- **WHEN** se pulsa **Deshacer**
- **THEN** cada persona tiene la nota que tenía, y el formulario está como antes

### Requirement: Tapar las notas

En la tabla de un cuestionario se debe (MUST) poder tapar las notas. Tapadas, no se debe (MUST NOT) leer la nota de nadie, ni qué respuestas están acertadas, ni ordenar por nota. El navegador debe (MUST) recordarlo hasta que se destapen.

#### Scenario: Alguien mira la pantalla

- **GIVEN** la tabla de un cuestionario con las notas a la vista
- **WHEN** se pulsa «Tapar las notas»
- **THEN** en lugar de cada nota hay tres puntos, y se sigue leyendo a quién le falta algo por corregir

#### Scenario: Una dirección que ordena por nota

- **GIVEN** las notas tapadas
- **WHEN** se abre una dirección guardada que ordenaba la tabla por nota
- **THEN** la tabla sale ordenada por fecha

### Requirement: Taparlas al presentar

Al presentar un cuestionario, las notas de su tabla se deben (MUST) tapar solas en ese navegador, también en las pestañas que ya estaban abiertas.

#### Scenario: Se deja de presentar

- **GIVEN** un cuestionario que se está presentando en la pared
- **WHEN** quien lo presenta sale y abre la tabla
- **THEN** las notas están tapadas, y las ve si pulsa «Ver las notas»

### Requirement: Volver a corregir al cambiar la respuesta correcta

Al publicar un cuestionario en el que ha cambiado una respuesta correcta y que ya tiene respuestas, se debe (MUST) poder elegir entre corregirlas otra vez y dejarlas como están. Antes de elegir se debe (MUST) leer cuántas notas suben y cuántas bajan. Los puntos que ha puesto una persona no deben (MUST NOT) cambiar.

#### Scenario: La correcta estaba equivocada

- **GIVEN** un cuestionario con 30 respuestas, y en el borrador otra respuesta correcta
- **WHEN** quien edita abre la página de publicar
- **THEN** lee cuál era y cuál es ahora, cuántas notas suben y cuántas bajan, y puede elegir

#### Scenario: Se corrigen otra vez

- **GIVEN** alguien que había puesto lo que ahora es correcto
- **WHEN** se publica con «Corregirlas otra vez»
- **THEN** tiene los puntos de esa pregunta, aunque respondiera una versión anterior

#### Scenario: Se dejan como están

- **GIVEN** alguien que había puesto lo que ahora es correcto
- **WHEN** se publica con «Dejarlas como están»
- **THEN** conserva la nota que tenía, y quien responda después lo mismo tiene los puntos

#### Scenario: Alguien ya había puesto los puntos

- **GIVEN** una respuesta con los puntos puestos por una persona
- **WHEN** se publica con «Corregirlas otra vez»
- **THEN** conserva esos puntos

#### Scenario: La correcta es una opción nueva

- **GIVEN** una pregunta a la que se le añade una opción, que pasa a ser la única correcta
- **WHEN** quien edita abre la página de publicar
- **THEN** no se ofrece corregir otra vez, porque nadie la pudo elegir

### Requirement: Decir a quien le cambia la nota que tiene otra

Al volver a corregir se debe (MUST) poder avisar por correo a quien le cambia la nota y ya la podía leer entera. El correo no debe (MUST NOT) decir la nota. No se debe (MUST NOT) avisar a quien tiene la misma.

#### Scenario: Una nota ya publicada baja

- **GIVEN** una persona que ya ha leído su nota, y a la que le baja al corregir otra vez
- **WHEN** se publica con «Decírselo por correo»
- **THEN** recibe un correo que dice que su nota es otra, con el enlace para leerla

### Requirement: Ver qué notas han cambiado

En la tabla de un cuestionario se debe (MUST) poder ver sólo las notas que han cambiado porque ahora es correcta otra respuesta, con la que tenían antes.

#### Scenario: Después de corregir otra vez

- **GIVEN** un cuestionario en el que han cambiado 26 notas
- **WHEN** quien ve las respuestas pulsa «Han cambiado»
- **THEN** ve esas 26, y al lado de cada nota la que tenía

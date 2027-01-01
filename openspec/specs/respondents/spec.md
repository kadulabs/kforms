# respondents Specification

## Purpose

Quién puede responder un formulario, qué se guarda de cada persona y qué se le dice antes de empezar.

## Requirements

### Requirement: Quién puede responder

Quien creó un formulario debe (MUST) poder elegir quién lo responde: cualquiera que tenga la dirección, o quien entre con su cuenta. Al principio debe (MUST) ser
cualquiera. Sin haber entrado, no se deben (MUST NOT) ver las preguntas de un formulario que pide la cuenta.

#### Scenario: Pide la cuenta

- **GIVEN** un formulario que pide la cuenta
- **WHEN** lo abre alguien que no ha entrado
- **THEN** ve su título, para quién es y un botón para entrar, y ninguna pregunta
- **AND** al entrar vuelve al formulario, y puede responderlo

#### Scenario: Una petición preparada a mano

- **WHEN** alguien que no ha entrado envía una respuesta a un formulario que pide la cuenta
- **THEN** el servidor no la guarda

#### Scenario: La sesión termina mientras se rellena

- **GIVEN** alguien que está rellenando un formulario que pide la cuenta
- **WHEN** su sesión termina, y después pulsa «Enviar»
- **THEN** se le dice que tiene que entrar otra vez
- **AND** al volver, lo que había escrito sigue ahí

#### Scenario: Un ordenador compartido

- **GIVEN** alguien que ha dejado a medias un formulario que pide la cuenta, y ha salido
- **WHEN** otra persona entra en el mismo navegador y lo abre
- **THEN** lo ve en blanco

### Requirement: Saber qué se guarda

En un formulario que pide la cuenta, la página debe (MUST) decir antes de empezar si se guarda quién responde. Un envío no se debe (MUST NOT) guardar con el
nombre de la persona si la página le había dicho que era anónimo.

#### Scenario: Con su nombre

- **WHEN** alguien abre un formulario que pide la cuenta
- **THEN** lee con qué nombre responde, y que quien lo gestiona lo verá

#### Scenario: Deja de ser anónimo mientras se rellena

- **GIVEN** alguien que está rellenando un formulario anónimo
- **WHEN** quien lo creó decide que deje de serlo, y después esa persona pulsa «Enviar»
- **THEN** no se guarda nada, y se le dice qué ha cambiado
- **AND** puede enviarlo con su nombre, o no

### Requirement: Respuestas anónimas

Un formulario que pide la cuenta debe (MUST) poder ser anónimo. Entonces no se debe (MUST NOT) guardar con la respuesta quién la envía, ni se debe (MUST NOT)
poder saber desde la aplicación.

#### Scenario: Anónimo

- **GIVEN** un formulario anónimo
- **WHEN** alguien entra con su cuenta y lo envía
- **THEN** quien lo creó ve la respuesta sin nombre ni correo, tampoco en lo que descarga

#### Scenario: Se decide más tarde que sea anónimo

- **GIVEN** un formulario con respuestas que tienen nombre
- **WHEN** quien lo creó decide que sea anónimo
- **THEN** las que llegan desde entonces no tienen nombre, y las de antes lo conservan

### Requirement: Una respuesta por persona

Un formulario que pide la cuenta debe (MUST) poder limitarse a una respuesta por persona, también si es anónimo. Repetir un envío que no se sabe si llegó no
debe (MUST NOT) contar como otra respuesta. Una solicitud retirada no debe (MUST NOT) contar, salvo que sea anónima.

#### Scenario: Ya había respondido

- **GIVEN** un formulario de una respuesta por persona
- **WHEN** lo abre alguien que ya lo ha respondido
- **THEN** la página le dice que ya lo respondió, y no puede volver a hacerlo

#### Scenario: Desde dos ventanas a la vez

- **WHEN** la misma persona envía dos respuestas distintas a la vez
- **THEN** se guarda una, y la otra se rechaza

#### Scenario: Se limita más tarde

- **GIVEN** un formulario que alguien ha respondido con su nombre
- **WHEN** quien lo creó lo limita a una por persona
- **THEN** esa persona ya no puede responder otra vez

#### Scenario: Ha retirado la suya

- **GIVEN** una solicitud que admite una por persona
- **WHEN** alguien retira la que había enviado y abre el formulario
- **THEN** puede enviar otra

### Requirement: Los ajustes valen al momento

Quién puede responder, si es anónimo y el límite por persona se deben (MUST) poder cambiar sin publicar otra vez, y deben (MUST) valer desde ese momento. Una
copia del formulario y el fichero de su definición no deben (MUST NOT) llevarlos.

#### Scenario: Con cambios a medias en el editor

- **GIVEN** un formulario publicado, con cambios que todavía no se han publicado
- **WHEN** quien lo creó pide la cuenta en **Ajustes**
- **THEN** la siguiente persona que lo abre tiene que entrar, y ve las preguntas publicadas

### Requirement: Sólo algunas personas y grupos

Quien creó un formulario debe (MUST) poder limitarlo a las personas y los grupos que diga. Sólo lo debe (MUST) poder responder quien entre con su cuenta y esté en
la lista, por su correo o por uno de sus grupos. Añadir y quitar debe (MUST) valer desde ese momento.

#### Scenario: Está en un grupo de la lista

- **GIVEN** un formulario limitado al profesorado de Química
- **WHEN** entra alguien de ese grupo
- **THEN** puede responderlo

#### Scenario: No está en la lista

- **GIVEN** un formulario limitado a tres personas
- **WHEN** entra otra
- **THEN** ve su título y para quién es, y que no puede responderlo, y ninguna pregunta
- **AND** ve con qué cuenta ha entrado, y puede entrar con otra

#### Scenario: Se quita a alguien que lo estaba rellenando

- **GIVEN** alguien que está rellenando un formulario limitado
- **WHEN** quien lo creó la quita de la lista, y después esa persona pulsa «Enviar»
- **THEN** no se guarda nada, y se le dice por qué

#### Scenario: Un correo sin comprobar

- **GIVEN** un formulario limitado a un correo
- **WHEN** entra alguien que ha escrito ese correo en su cuenta, sin que nadie lo haya comprobado
- **THEN** no puede responderlo

### Requirement: Escribir la lista

Se debe (MUST) poder añadir muchos correos a la vez, copiados de otro programa, y también a quien no haya entrado nunca. Si algo de lo que se pega no es un correo,
no se debe (MUST NOT) añadir una parte sin decirlo.

#### Scenario: Una lista copiada de un correo

- **WHEN** quien creó el formulario pega `Ana García <ana@example.org>; luis@example.org`
- **THEN** quedan en la lista las dos personas

#### Scenario: Uno está mal escrito

- **WHEN** pega cuatro líneas, y una de ellas no es un correo
- **THEN** no se añade ninguna, se le dice cuál es, y lo que había pegado sigue en su sitio

#### Scenario: Un grupo en el que no ha entrado nadie

- **WHEN** escribe el nombre de un grupo que no se conoce
- **THEN** queda en la lista, y la lista dice que no ha entrado nadie de ese grupo

### Requirement: Saber el plazo

Quien responde debe (MUST) saber hasta cuándo puede enviarlo, si hay una fecha, y quien llega antes de que se abra, cuándo podrá.

#### Scenario: Todavía no se ha abierto

- **GIVEN** un formulario que se abre el lunes a las 9:00
- **WHEN** alguien lo abre el domingo
- **THEN** lee cuándo se abre y cuándo se cierra, y ninguna pregunta

#### Scenario: Hay una fecha de cierre

- **WHEN** alguien empieza a rellenar un formulario que se cierra en una fecha
- **THEN** lee la fecha y la hora desde el primer paso

#### Scenario: Se acaba el plazo mientras se rellena

- **GIVEN** alguien que está rellenando un formulario
- **WHEN** pasa la hora de cierre, y después pulsa «Enviar»
- **THEN** no se guarda nada, y se le dice que se ha cerrado

### Requirement: Volver a lo que ya se respondió

A quien ya ha respondido un formulario de una respuesta por persona se le debe (MUST) decir cuándo lo hizo y llevar a su envío, si no fue anónimo.

#### Scenario: Ya respondió con su nombre

- **GIVEN** alguien que respondió con su nombre
- **WHEN** vuelve a la dirección del formulario
- **THEN** lee cuándo respondió, y puede ver su respuesta

#### Scenario: Ya respondió de forma anónima

- **GIVEN** alguien que respondió de forma anónima
- **WHEN** vuelve a la dirección del formulario
- **THEN** lee que ya ha respondido, sin ninguna fecha

### Requirement: Permitir que se cambie lo enviado

Quien crea un formulario debe (MUST) poder permitir que se cambie lo enviado. Sólo tiene efecto si el formulario pide la cuenta y no es anónimo, y mientras no
pueda tenerlo se debe (MUST) decir por qué.

#### Scenario: Al principio

- **WHEN** alguien crea un formulario
- **THEN** lo que se envía no se puede cambiar

#### Scenario: En un formulario anónimo

- **GIVEN** un formulario que permite cambiar lo enviado
- **WHEN** quien lo creó lo hace anónimo
- **THEN** la opción deja de estar marcada y lee por qué, y vuelve a estarlo si deja de ser anónimo

### Requirement: A quien se invita se le cumple lo que se le dijo

Quien responde con una invitación debe (MUST) leer antes de empezar qué sabrá quien le invitó. Un formulario anónimo al que se ha invitado a alguien no debe (MUST NOT) poder dejar de serlo.

#### Scenario: Le han invitado

- **WHEN** una persona abre el enlace de su invitación
- **THEN** lee que quien creó el formulario sabrá si ha respondido

#### Scenario: Le han invitado a uno anónimo

- **WHEN** una persona abre el enlace de su invitación a un formulario anónimo
- **THEN** lee que se sabrá cuántas personas han respondido, pero no si ella lo ha hecho

#### Scenario: Quiere saber quién es quién

- **GIVEN** un formulario anónimo con invitaciones
- **WHEN** quien lo creó intenta que deje de ser anónimo
- **THEN** no cambia nada, y lee por qué

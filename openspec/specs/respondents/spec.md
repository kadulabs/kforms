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
debe (MUST NOT) contar como otra respuesta.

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

### Requirement: Los ajustes valen al momento

Quién puede responder, si es anónimo y el límite por persona se deben (MUST) poder cambiar sin publicar otra vez, y deben (MUST) valer desde ese momento. Una
copia del formulario y el fichero de su definición no deben (MUST NOT) llevarlos.

#### Scenario: Con cambios a medias en el editor

- **GIVEN** un formulario publicado, con cambios que todavía no se han publicado
- **WHEN** quien lo creó pide la cuenta en **Ajustes**
- **THEN** la siguiente persona que lo abre tiene que entrar, y ve las preguntas publicadas

# time-limit Specification

## Purpose

Que todo el mundo tenga el mismo tiempo para responder un formulario, lo tenga a la vista, y no pierda lo que ha respondido cuando se le acaba.

## Requirements

### Requirement: Un tiempo máximo para responder

Quien crea un formulario debe (MUST) poder decir en cuántos minutos hay que responderlo. Lo que cambie debe (MUST) valer para quien empiece después.

#### Scenario: Al principio

- **WHEN** alguien crea un formulario
- **THEN** no tiene tiempo máximo

#### Scenario: Se cambia mientras alguien responde

- **GIVEN** alguien que ha empezado un formulario de 30 minutos
- **WHEN** quien lo creó pone 10
- **THEN** esa persona conserva sus 30 minutos

### Requirement: Saberlo antes de empezar

Quien abre un formulario con tiempo máximo debe (MUST) leer cuánto tendrá y qué pasa al acabarse, y no debe (MUST NOT) ver las preguntas hasta que empieza.

#### Scenario: Antes de empezar

- **GIVEN** un formulario de 30 minutos
- **WHEN** alguien abre su dirección
- **THEN** lee que tendrá 30 minutos, que cuentan aunque cierre la página, y que al acabarse se envía lo que haya respondido

#### Scenario: Se cierra antes

- **GIVEN** un formulario de 30 minutos que se cierra dentro de 10
- **WHEN** alguien abre su dirección
- **THEN** lee que tendrá 10 minutos, y por qué

### Requirement: El tiempo que queda

Mientras responde, la persona debe (MUST) ver siempre cuánto le queda. A falta de cinco minutos y de uno se le debe (MUST) decir también a quien usa un lector de
pantalla.

#### Scenario: Cierra la página y vuelve

- **GIVEN** alguien que empezó hace 5 minutos un formulario de 30, y cerró la página
- **WHEN** vuelve a abrirlo
- **THEN** sigue donde estaba, con lo que había escrito, y le quedan 25 minutos

#### Scenario: En otro ordenador

- **GIVEN** alguien que empezó con su cuenta un formulario que guarda su nombre
- **WHEN** lo abre en otro ordenador, después de entrar
- **THEN** sigue con lo que había escrito y el tiempo que le quedaba

#### Scenario: Anónimo y una vez por persona

- **GIVEN** alguien que ha empezado un formulario anónimo de una respuesta por persona
- **WHEN** lo abre en otro navegador
- **THEN** no puede empezar otra vez, y lee que siga donde lo empezó

### Requirement: Cuando se acaba el tiempo

Al acabarse el tiempo se debe (MUST) enviar lo que la persona haya respondido, aunque falten preguntas obligatorias y aunque no esté delante. Después no se debe
(MUST NOT) poder seguir.

#### Scenario: Está delante

- **WHEN** el tiempo se acaba mientras alguien escribe
- **THEN** se envía lo que hay, y lee que se ha acabado el tiempo y el número de su respuesta

#### Scenario: Se le ha apagado el ordenador

- **GIVEN** alguien que ha respondido tres preguntas y ha perdido la conexión
- **WHEN** se acaba el tiempo
- **THEN** llega su respuesta con esas tres
- **AND** al volver a abrir el formulario en ese navegador, lee que se ha enviado y su número

#### Scenario: Se cierra el formulario a mano

- **GIVEN** varias personas que están respondiendo
- **WHEN** quien lo creó deja de recibir respuestas
- **THEN** se acaba el tiempo de todas, y llega lo que cada una había respondido

### Requirement: Lo que está a medias no lo ve nadie

Lo que se está respondiendo no debe (MUST NOT) verse en las respuestas hasta que se envía. Si las respuestas son anónimas, tampoco se debe (MUST NOT) guardar
mientras tanto de quién es.

#### Scenario: Quien gestiona mira la tabla

- **GIVEN** alguien que está respondiendo
- **WHEN** quien gestiona el formulario abre las respuestas
- **THEN** la suya no está todavía

### Requirement: Una escala a medias no se pierde

Si el tiempo se acaba con una escala obligatoria a medias, se deben (MUST) enviar las filas que estaban respondidas.

#### Scenario: Le faltaba una fila

- **GIVEN** una escala obligatoria con tres de sus cuatro filas respondidas
- **WHEN** se acaba el tiempo
- **THEN** quien recibe la respuesta ve esas tres, y la cuarta sin responder

### Requirement: Una sola vez, aunque se empiece dos

Si el formulario admite una respuesta por persona, no se debe (MUST NOT) guardar una segunda, aunque se haya empezado mientras se enviaba la primera.

#### Scenario: En dos ventanas

- **GIVEN** alguien que empieza otra vez en una ventana justo cuando está enviando en otra
- **WHEN** envía la segunda
- **THEN** no se guarda, y lee que ya había respondido

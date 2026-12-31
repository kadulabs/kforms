# Cambios

## RENAMED Requirements

- FROM: `### Requirement: Dos ventanas a la vez`
- TO: `### Requirement: Juntar lo que se cambia a la vez`

## MODIFIED Requirements

### Requirement: El borrador se guarda solo

Todo lo que se cambia se debe (MUST) guardar sin pulsar nada, y se debe (MUST) decir si está guardado. Si no hay conexión, se debe (MUST) poder seguir: se guarda en el navegador y se junta al volver. No debe (MUST NOT) cambiar lo que ya se ha publicado.

#### Scenario: Cerrar y volver

- **GIVEN** alguien que ha añadido dos preguntas y ve «Guardado»
- **WHEN** cierra el navegador y vuelve a abrir el editor
- **THEN** encuentra las dos

#### Scenario: Sin conexión

- **GIVEN** alguien que edita y se queda sin conexión
- **WHEN** cambia una pregunta
- **THEN** la página dice desde cuándo no hay conexión, y que puede seguir
- **AND** al volver, se guarda sin que pulse nada

#### Scenario: Se cierra la página sin conexión

- **GIVEN** un cambio hecho sin conexión
- **WHEN** quien lo hizo cierra la página y otro día abre el editor en el mismo navegador
- **THEN** el cambio está, y se guarda

#### Scenario: La sesión ha terminado

- **WHEN** la sesión termina mientras alguien edita
- **THEN** la página se queda como está, y dice que hay que volver a entrar

#### Scenario: Ya estaba publicado

- **GIVEN** un formulario que recibe respuestas
- **WHEN** quien lo creó cambia una pregunta
- **THEN** quien lo abre para responder ve la pregunta de antes

### Requirement: Deshacer y rehacer

Cada cambio se debe (MUST) poder deshacer y rehacer, con un botón y con el teclado. Lo que se escribe seguido en un campo es un solo cambio. No se debe (MUST NOT) deshacer lo que ha cambiado otra persona.

#### Scenario: Eliminar por error

- **WHEN** alguien elimina un bloque y pulsa «Deshacer»
- **THEN** el bloque vuelve a su sitio, con todo lo que tenía

#### Scenario: Con lo de otra persona

- **GIVEN** alguien que ha cambiado el texto de una pregunta, y otra persona, su ayuda
- **WHEN** la primera pulsa «Deshacer»
- **THEN** la pregunta vuelve a decir lo de antes, y la ayuda nueva se queda

### Requirement: Juntar lo que se cambia a la vez

Lo que cambian dos personas, o una en dos ventanas, se debe (MUST) juntar sin preguntar, y a cada una le debe (MUST) llegar lo de la otra. Un cambio no se debe (MUST NOT) guardar encima de otro que no se ha visto. Lo que una persona ha cambiado no se debe (MUST NOT) perder porque otra lo elimine.

#### Scenario: Cambiado en otra ventana

- **GIVEN** el mismo formulario abierto en dos ventanas
- **WHEN** se cambia una pregunta en una y otra pregunta en la otra
- **THEN** en las dos están los dos cambios

#### Scenario: En la misma pregunta

- **GIVEN** dos personas con la misma pregunta abierta
- **WHEN** una cambia su texto y la otra, su ayuda
- **THEN** la pregunta se queda con las dos cosas

#### Scenario: Una la elimina y la otra la cambia

- **WHEN** alguien elimina una pregunta a la vez que otra persona le cambia el texto
- **THEN** la pregunta se queda, con el texto nuevo

## ADDED Requirements

### Requirement: Saber quién más está editando

El editor debe (MUST) decir quién más lo tiene abierto y en qué parte está, y debe (MUST) dejar ir allí. No se debe (MUST NOT) distinguir a cada persona sólo por un color. Quien usa un lector de pantalla no debe (MUST NOT) oír cada movimiento de las demás.

#### Scenario: Otra persona en una pregunta

- **GIVEN** dos personas en el editor
- **WHEN** una elige una pregunta
- **THEN** la otra ve un marco con su nombre en esa pregunta

#### Scenario: Ir a donde está

- **WHEN** alguien pulsa los círculos de arriba y elige a una persona
- **THEN** se abre lo que esa persona tiene elegido

#### Scenario: Se va

- **WHEN** una persona cierra el editor
- **THEN** en unos segundos las demás dejan de verla

### Requirement: Elegir entre dos textos

Si dos personas escriben a la vez el mismo texto, quien llega después debe (MUST) ver los dos y elegir. Hasta entonces no debe (MUST NOT) perderse ninguno, las demás deben (MUST) ver el que llegó antes, y quien tiene que elegir no debe (MUST NOT) poder publicar.

#### Scenario: Pone el suyo

- **GIVEN** alguien que ve dos textos para la misma pregunta
- **WHEN** pulsa «Poner el mío»
- **THEN** la otra persona ve ese texto

#### Scenario: Sigue con otra cosa

- **GIVEN** un texto por decidir
- **WHEN** alguien pasa a otra pregunta
- **THEN** arriba pone que falta 1 texto por decidir
- **AND** al pulsarlo vuelve a él

### Requirement: Recuperar lo que ha eliminado otra persona

Si otra persona elimina lo que alguien tiene abierto, se le debe (MUST) decir quién y qué, y se debe (MUST) poder recuperar.

#### Scenario: Era la suya

- **GIVEN** alguien con una pregunta abierta
- **WHEN** otra persona la elimina y la primera pulsa «Recuperarla»
- **THEN** la pregunta vuelve a su sitio, con todo lo que tenía

### Requirement: Dejar de poder editar

Si alguien pierde el permiso mientras edita, se le debe (MUST) decir, y debe (MUST) poder copiar los textos que no han llegado a guardarse.

#### Scenario: Estaba escribiendo

- **GIVEN** alguien que está escribiendo una ayuda
- **WHEN** quien creó el formulario le quita el permiso
- **THEN** la página dice que ya no puede cambiarlo, y le deja copiar lo que escribía

# editing

## ADDED Requirements

### Requirement: Elegir el aspecto de un formulario

Quien edita debe (MUST) poder elegir un tema o un color propio, cómo es la portada, y poner y quitar las tres imágenes. Mientras elige debe (MUST) ver el formulario como lo verá quien
responda, en un ordenador o en un móvil. Se debe (MUST) guardar solo y poder deshacerse, como lo demás.

#### Scenario: Cambiar de tema

- **GIVEN** un formulario con el aspecto de la universidad
- **WHEN** quien lo edita elige el tema «Bosque»
- **THEN** el formulario del centro cambia al momento
- **AND** quien responde no lo ve hasta que se publica

#### Scenario: Un color con el que no se lee

- **WHEN** alguien elige como color propio un amarillo claro
- **THEN** se le dice que en los textos se usará uno más oscuro, y se le enseña cuál
- **AND** puede quedarse con el suyo

#### Scenario: Volver atrás del todo

- **GIVEN** un formulario con tema, portada e imágenes
- **WHEN** alguien pulsa «Volver al aspecto de la universidad»
- **THEN** no queda nada de lo elegido, y se puede deshacer

### Requirement: Elegir la parte de la imagen que se ve

La imagen de cabecera se recorta de una forma distinta en cada portada y en cada pantalla. Quien edita debe (MUST) poder decir qué parte no puede faltar, y ver cómo queda en un ordenador y
en un móvil. Si la imagen es pequeña para su sitio, se debe (MUST) decir.

#### Scenario: Lo importante está en una esquina

- **GIVEN** una imagen con el dibujo abajo a la derecha
- **WHEN** quien edita dice que esa parte no puede faltar
- **THEN** el dibujo se ve entero en las dos muestras, y también al responder

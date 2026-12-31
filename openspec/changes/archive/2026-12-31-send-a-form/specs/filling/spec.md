## MODIFIED Requirements

### Requirement: Rellenar por pasos

Cada página de un formulario es un paso, y el último es revisar. Se debe (MUST) ver en qué paso se está y cuántos hay. Volver atrás no debe
(MUST NOT) perder nada, tampoco con el botón del navegador. Un formulario de una sola página no tiene pasos: se envía desde ella.

#### Scenario: Ir y volver

- **GIVEN** alguien que ha rellenado la primera página y está en la segunda
- **WHEN** pulsa el botón de atrás del navegador
- **THEN** vuelve a la primera, con lo que había puesto

#### Scenario: Saltarse un paso

- **WHEN** alguien abre la dirección del último paso sin haber respondido lo obligatorio del primero
- **THEN** llega al primero

#### Scenario: Una sola página

- **GIVEN** un formulario con una página
- **WHEN** alguien lo abre
- **THEN** ve cuántas preguntas tiene, y el botón de enviar

### Requirement: Seguir más tarde

Lo escrito se debe (MUST) guardar en el navegador en cuanto se escribe, también si está a medias, y se debe (MUST) poder borrar. Al enviarlo, se
borra solo. Hasta entonces, no debe (MUST NOT) salir de él.

#### Scenario: Cerrar y volver

- **GIVEN** alguien que ha rellenado parte de un formulario
- **WHEN** cierra el navegador y vuelve a abrir la dirección
- **THEN** encuentra lo que había escrito

#### Scenario: Empezar de nuevo

- **WHEN** alguien pide borrar lo que ha escrito, y lo confirma
- **THEN** el formulario está en blanco, y en el navegador no queda nada

#### Scenario: Después de enviar

- **WHEN** alguien envía el formulario y lo vuelve a abrir
- **THEN** está en blanco

#### Scenario: El navegador no deja guardar

- **WHEN** el navegador no permite guardar nada
- **THEN** el formulario se puede rellenar igual, y no dice que esté guardado

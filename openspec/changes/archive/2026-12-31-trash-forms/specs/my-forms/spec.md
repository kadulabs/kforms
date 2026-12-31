# my-forms

## ADDED Requirements

### Requirement: Eliminar un formulario

Quien creó un formulario debe (MUST) poder eliminarlo. Durante 30 días debe (MUST) estar en su papelera con todo lo que tiene. Mientras tanto nadie debe (MUST NOT) poder responderlo ni ver sus respuestas, y su dirección no debe
(MUST NOT) quedar libre.

#### Scenario: Uno que ya no se usa

- **GIVEN** un formulario con 128 respuestas, compartido con otra persona
- **WHEN** quien lo creó pulsa «Eliminar el formulario» en sus ajustes, y lo confirma
- **THEN** ya no está en «Mis formularios» de nadie, y quien abre su dirección lee que no existe
- **AND** quien lo creó lee hasta cuándo estará en la papelera

#### Scenario: Se ha equivocado

- **GIVEN** un formulario que recibía respuestas, y que alguien acaba de eliminar
- **WHEN** pulsa «Deshacer»
- **THEN** está otra vez en su lista, y recibe respuestas

#### Scenario: Quien había respondido

- **GIVEN** alguien que respondió con su cuenta a un formulario que está en la papelera
- **WHEN** abre «Mis envíos»
- **THEN** lo que envió sigue ahí

### Requirement: Recuperar un formulario

Quien eliminó un formulario debe (MUST) poder recuperarlo de la papelera con su dirección, sus respuestas y sus ajustes. Si estaba publicado debe (MUST) volver cerrado.

#### Scenario: Tres semanas después

- **GIVEN** un formulario que se eliminó hace tres semanas
- **WHEN** quien lo creó abre la papelera y pulsa «Recuperar»
- **THEN** vuelve a estar en «Mis formularios» con sus respuestas, cerrado
- **AND** desde el aviso puede ir a sus ajustes, para abrirlo

#### Scenario: Recupera un borrador

- **GIVEN** un borrador que está en la papelera
- **WHEN** se recupera
- **THEN** vuelve a ser un borrador

### Requirement: Borrar un formulario del todo

A los 30 días, un formulario de la papelera se debe (MUST) borrar con sus respuestas, sus ficheros y todo lo demás. Quien lo creó debe (MUST) poder hacerlo antes, después de leer cuántas respuestas se borran. Entonces su
dirección debe (MUST) quedar libre.

#### Scenario: No quiere esperar

- **WHEN** quien lo eliminó pulsa «Borrar del todo» en la papelera
- **THEN** lee que se borran también sus 312 respuestas, y que no se puede recuperar
- **AND** al confirmarlo no queda nada

#### Scenario: Las respuestas se tienen que conservar

- **GIVEN** una instalación con `DELETE_SUBMISSIONS=no`
- **WHEN** quien creó un formulario que ya tiene respuestas abre sus ajustes
- **THEN** lee que no se puede eliminar, y no hay botón para hacerlo
- **AND** los que ya estaban en la papelera con respuestas no se borran a los 30 días

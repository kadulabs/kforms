# sharing Specification

## Purpose

Con quién comparte las respuestas de un formulario quien lo creó, y qué puede hacer esa persona.

## Requirements

### Requirement: Compartir las respuestas

Quien creó un formulario debe (MUST) poder decir quién más ve sus respuestas, escribiendo su correo. Debe (MUST) ver con quién las comparte. Quien las ve no debe
(MUST NOT) poder cambiar esa lista ni verla.

#### Scenario: Con alguien que ya ha entrado alguna vez

- **WHEN** quien creó el formulario añade el correo de esa persona
- **THEN** esa persona tiene el formulario en «Mis formularios», y ve y descarga sus respuestas

#### Scenario: Con alguien que no ha entrado nunca

- **WHEN** quien creó el formulario añade su correo
- **THEN** la lista dice que aún no ha entrado
- **AND** cuando entra por primera vez con ese correo, ya puede verlas

#### Scenario: Un correo mal escrito

- **WHEN** se escribe algo que no es un correo
- **THEN** no se añade a nadie, y se explica junto al campo

#### Scenario: Quien sólo puede verlas

- **WHEN** una persona con la que se han compartido abre la página de las personas
- **THEN** ve que no puede, y no recibe la lista

### Requirement: Dejar de compartirlas

Quien creó el formulario debe (MUST) poder quitar a cualquiera, y deshacerlo si se ha equivocado. Debe (MUST) valer desde la siguiente petición de esa persona.

#### Scenario: Tenía la página abierta

- **GIVEN** una persona que está viendo las respuestas
- **WHEN** quien creó el formulario la quita, y ella abre otra
- **THEN** ya no la ve

#### Scenario: Por error

- **WHEN** quien creó el formulario quita a alguien y pulsa «Deshacer»
- **THEN** esa persona vuelve a poder verlas

### Requirement: El correo tiene que estar comprobado

Lo que se comparte con un correo no se debe (MUST NOT) dar a quien ha entrado con esa dirección si el servicio de cuentas no la ha comprobado.

#### Scenario: Una dirección que alguien ha escrito en su cuenta

- **GIVEN** un formulario compartido con el correo de otra persona
- **WHEN** alguien pone ese correo en su propia cuenta, sin comprobar, y entra
- **THEN** no ve el formulario

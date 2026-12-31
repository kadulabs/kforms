# my-forms Specification

## Purpose

La página donde cada persona encuentra los formularios que ha creado y los que otras han compartido con ella.

## Requirements

### Requirement: Los formularios de una persona

Quien ha entrado debe (MUST) ver en una página los formularios que ha creado y los que han compartido con ella, y ninguno más. De cada uno, su título, su
dirección, si es un borrador, recibe respuestas o está cerrado, cuántas tiene, cuándo llegó la última y de quién es. Los que han cambiado o han recibido algo más
tarde van primero.

#### Scenario: Suyos y compartidos

- **GIVEN** una persona que ha creado un formulario y puede ver las respuestas de otro
- **WHEN** abre «Mis formularios»
- **THEN** ve los dos, y de quién es cada uno
- **AND** no ve los de los demás

#### Scenario: Un borrador

- **GIVEN** una persona que acaba de crear un formulario
- **WHEN** abre «Mis formularios»
- **THEN** es el primero, y pone que es un borrador

#### Scenario: Uno cerrado

- **GIVEN** un formulario con respuestas que ya no recibe más
- **WHEN** quien lo creó abre «Mis formularios»
- **THEN** pone que está cerrado, y puede ver las respuestas

#### Scenario: Ninguno

- **WHEN** una persona que no tiene ninguno abre «Mis formularios»
- **THEN** la página lo dice, y explica qué habrá ahí
- **AND** si puede crear formularios, tiene cómo crear el primero

#### Scenario: En un móvil

- **WHEN** la página se abre en una ventana de 320 píxeles
- **THEN** se lee todo sin desplazarse hacia los lados

### Requirement: Ir a las respuestas

Desde cada formulario publicado de la lista se debe (MUST) poder ir a sus respuestas y, si las recibe, también abrirlo como quien lo responde.

#### Scenario: Ver las respuestas

- **WHEN** alguien pulsa «Ver respuestas» en uno de sus formularios
- **THEN** ve la tabla con sus respuestas

### Requirement: Ir a editarlo

Quien creó un formulario debe (MUST) poder ir a editarlo desde la lista. En los de otras personas no debe (MUST NOT) aparecer.

#### Scenario: Uno propio y uno compartido

- **GIVEN** una persona que ha creado un formulario y puede ver las respuestas de otro
- **WHEN** abre «Mis formularios»
- **THEN** sólo el suyo se puede editar

### Requirement: Cada persona ve sus páginas

A quien no puede crear formularios ni ver las respuestas de ninguno no se le debe (MUST NOT) ofrecer **Mis formularios** entre sus páginas.

#### Scenario: Alguien que sólo responde

- **GIVEN** alguien sin permiso para crear formularios, con quien no se ha compartido ninguno
- **WHEN** entra en **Mis envíos**
- **THEN** esa es la única página que se le ofrece

# my-forms Specification

## Purpose

La página donde cada persona encuentra los formularios que ha creado y los que otras han compartido con ella.

## Requirements

### Requirement: Los formularios de una persona

Quien ha entrado debe (MUST) ver en una página los formularios que ha creado y los que han compartido con ella, y ninguno más. De cada uno, su título, su
dirección, cuántas respuestas tiene, cuándo llegó la última y de quién es. Los que han recibido algo más tarde van primero.

#### Scenario: Suyos y compartidos

- **GIVEN** una persona que ha creado un formulario y puede ver las respuestas de otro
- **WHEN** abre «Mis formularios»
- **THEN** ve los dos, y de quién es cada uno
- **AND** no ve los de los demás

#### Scenario: Ninguno

- **WHEN** una persona que no tiene ninguno abre «Mis formularios»
- **THEN** la página lo dice, y explica qué habrá ahí

#### Scenario: En un móvil

- **WHEN** la página se abre en una ventana de 320 píxeles
- **THEN** se lee todo sin desplazarse hacia los lados

### Requirement: Ir a las respuestas

Desde cada formulario de la lista se debe (MUST) poder ir a sus respuestas, y también abrirlo como quien lo responde.

#### Scenario: Ver las respuestas

- **WHEN** alguien pulsa «Ver respuestas» en uno de sus formularios
- **THEN** ve la tabla con sus respuestas

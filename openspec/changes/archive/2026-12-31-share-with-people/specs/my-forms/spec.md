# Mis formularios

## MODIFIED Requirements

### Requirement: Ir a editarlo

Quien puede editar un formulario debe (MUST) poder ir a hacerlo desde la lista. En los que sólo puede ver no debe (MUST NOT) aparecer.

#### Scenario: Uno propio y uno compartido

- **GIVEN** una persona que ha creado un formulario y sólo puede ver las respuestas de otro
- **WHEN** abre «Mis formularios»
- **THEN** sólo el suyo se puede editar
- **AND** en el otro pone de quién es, y que sólo lo puede ver

## ADDED Requirements

### Requirement: Encontrar un formulario entre muchos

Quien tiene formularios propios y de otras personas debe (MUST) poder ver sólo los suyos, sólo los que puede editar o sólo los que puede ver. Con muchos, debe (MUST) poder buscar uno por su título o por
su dirección, sin que importen las mayúsculas ni las tildes.

#### Scenario: Sólo los suyos

- **GIVEN** una persona con ocho formularios suyos y seis de otras personas
- **WHEN** elige «Míos»
- **THEN** ve ocho

#### Scenario: Uno del que recuerda una palabra

- **WHEN** busca «jardin»
- **THEN** ve «Visitas guiadas al jardín botánico»

#### Scenario: No hay ninguno

- **WHEN** busca algo que no está en ninguno
- **THEN** la página lo dice, y ofrece volver a verlos todos

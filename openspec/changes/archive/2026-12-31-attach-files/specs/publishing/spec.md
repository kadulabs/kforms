# publishing

## ADDED Requirements

### Requirement: Pedir ficheros donde no se pueden adjuntar

En una instalación de producción sin antivirus no se debe (MUST NOT) poder publicar un formulario que pida ficheros, y se debe (MUST) decir por qué.

#### Scenario: Falta el antivirus

- **GIVEN** una instalación de producción con `ANTIVIRUS=no`
- **WHEN** alguien va a publicar un formulario con una pregunta de fichero
- **THEN** lee que ahí no se pueden adjuntar, con el enlace a la pregunta, y no puede publicar

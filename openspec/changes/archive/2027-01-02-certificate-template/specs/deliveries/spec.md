# Cambios

## ADDED Requirements

### Requirement: Una plantilla para dar certificados

Entre las plantillas debe (MUST) haber una para dar los certificados de un curso, con sus preguntas y su documento. El formulario que se crea con ella no debe (MUST NOT) poder responderlo nadie, sin tener que elegirlo en los ajustes. Antes de usarla se debe (MUST) leer el certificado con los datos de una persona inventada.

#### Scenario: Con la plantilla

- **GIVEN** una persona que puede crear formularios
- **WHEN** usa «Certificado de un curso» y lo publica
- **THEN** pone que lo rellena la unidad, y puede añadir a cada persona

#### Scenario: Sin documento de identidad

- **GIVEN** un certificado de una persona de la que no se ha escrito el documento de identidad, y que no ha superado el curso
- **WHEN** esa persona lo lee
- **THEN** pone que ha asistido, y no queda ningún hueco ni dice si lo ha superado

### Requirement: La copia de uno que no responde nadie

La copia de un formulario que no responde nadie debe (MUST) ser también así, se haga de uno propio, de una colección o con un enlace de plantilla.

#### Scenario: Una copia para otro curso

- **GIVEN** un formulario que rellena la unidad
- **WHEN** alguien crea otro con una copia
- **THEN** en los ajustes de la copia pone que lo rellena la unidad
- **AND** no tiene ningún otro ajuste del primero

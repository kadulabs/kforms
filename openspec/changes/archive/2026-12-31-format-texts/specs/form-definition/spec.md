# form-definition

## ADDED Requirements

### Requirement: Formato de los textos en la definición

La descripción de un formulario, de una página y de un bloque, la pregunta, su ayuda y las opciones deben (MUST) poder decir qué partes van en negrita, en cursiva, subrayadas o de otro color. Todas menos las opciones
deben (MUST) poder tener además partes de otro tamaño y enlaces. El texto no debe (MUST NOT) llevar ningún signo de su formato. Un enlace sólo debe (MUST) poder llevar a una web o a un correo.

#### Scenario: Se descarga la definición

- **GIVEN** una pregunta con una palabra en negrita
- **WHEN** se descarga la definición del formulario
- **THEN** el texto de la pregunta está tal cual, y aparte se dice desde qué carácter hasta cuál va en negrita

#### Scenario: Un enlace que es un programa

- **GIVEN** un fichero con un enlace que empieza por `javascript:`
- **WHEN** alguien lo carga
- **THEN** no se admite, y se dice en qué sitio está

#### Scenario: Sólo cambia el formato

- **GIVEN** un formulario publicado
- **WHEN** quien edita pone en negrita una parte de una pregunta y va a publicar
- **THEN** lee que ha cambiado el formato de esa pregunta, y no su texto

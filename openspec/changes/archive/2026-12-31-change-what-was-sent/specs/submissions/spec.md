# submissions

## ADDED Requirements

### Requirement: Saber qué respuestas han cambiado

Quien puede ver las respuestas debe (MUST) leer siempre lo último que se ha enviado y ver cuáles se han cambiado y cuándo, en la tabla, en cada respuesta y en las
descargas.

#### Scenario: Una respuesta cambiada

- **GIVEN** un formulario con tres respuestas, y una se ha cambiado hoy
- **WHEN** alguien abre la tabla
- **THEN** hay una columna **Cambiada**, con la fecha en esa respuesta y sin nada en las otras
- **AND** puede ordenar por ella

#### Scenario: Ninguna ha cambiado

- **WHEN** alguien abre la tabla de un formulario en el que nadie ha cambiado nada
- **THEN** no hay columna **Cambiada**

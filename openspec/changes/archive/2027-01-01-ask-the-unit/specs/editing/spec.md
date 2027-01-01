# Cambios

## ADDED Requirements

### Requirement: Escribir las preguntas de la unidad

Las preguntas que rellena la unidad se deben (MUST) poder escribir con el mismo editor, en un apartado que dice que quien responde no lo ve. De cada una se debe (MUST) poder elegir si quien respondió lee la respuesta. Al principio no la lee.

#### Scenario: Un importe para quien lo pidió

- **GIVEN** alguien que edita una solicitud de ayudas
- **WHEN** añade para la unidad «Importe concedido» y marca que quien respondió la puede leer
- **THEN** en el editor se ve cuál la lee, y las demás siguen siendo sólo para la unidad

#### Scenario: Sólo se traduce lo que se lee

- **GIVEN** un formulario en dos idiomas con preguntas para la unidad
- **WHEN** alguien mira qué falta por traducir
- **THEN** de ese apartado sólo están las que lee quien respondió

# Cambios

## ADDED Requirements

### Requirement: Un resguardo ya escrito

Quien edita un formulario debe (MUST) poder añadir de una vez un documento ya escrito con el número, la fecha y todo lo que se ha respondido. Si el formulario pide la cuenta y no es anónimo, debe (MUST) llevar también quién lo envió. Después es un documento como los demás.

#### Scenario: Con una pulsación

- **GIVEN** un formulario sin documentos
- **WHEN** quien lo edita pulsa «Añadir resguardo con lo respondido» y publica
- **THEN** quien responde puede leer e imprimir un resguardo con su número, su fecha y sus respuestas

#### Scenario: En dos idiomas

- **GIVEN** un formulario en castellano, traducido al inglés
- **WHEN** se añade el resguardo
- **THEN** está escrito en los dos idiomas

#### Scenario: Sin saber quién responde

- **GIVEN** un formulario que no pide la cuenta
- **WHEN** se añade el resguardo
- **THEN** no habla del nombre ni del correo de quien responde

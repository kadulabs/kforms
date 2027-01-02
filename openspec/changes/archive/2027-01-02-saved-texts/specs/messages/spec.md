# Cambios

## ADDED Requirements

### Requirement: Textos guardados para contestar

Donde la unidad escribe a quien envió una solicitud o una duda, debe (MUST) poder usar los textos guardados en ese formulario, y guardar con un nombre el que ha escrito. Usar uno no debe (MUST NOT) borrar lo que ya había ni enviar nada. Los debe (MUST) poder usar quien ve las respuestas, y sólo los debe (MUST) cambiar o quitar quien los guardó o quien edita el formulario.

#### Scenario: Lo de siempre

- **GIVEN** un texto guardado que dice qué documento falta
- **WHEN** quien revisa otra solicitud lo elige, debajo de un saludo que ya ha escrito
- **THEN** está debajo del saludo, y lo puede cambiar antes de enviarlo

#### Scenario: Guardarlo al escribirlo

- **GIVEN** una persona que acaba de escribir un motivo para denegar
- **WHEN** lo guarda con un nombre
- **THEN** las demás que revisan ese formulario lo encuentran al escribir

#### Scenario: El de otra persona

- **GIVEN** un texto que guardó una compañera, y una persona que no edita el formulario
- **WHEN** guarda otro con el mismo nombre
- **THEN** el de la compañera no cambia, y lee que elija otro nombre

#### Scenario: Otro formulario

- **GIVEN** un texto guardado en un formulario
- **WHEN** alguien revisa las solicitudes de otro
- **THEN** no está entre los suyos

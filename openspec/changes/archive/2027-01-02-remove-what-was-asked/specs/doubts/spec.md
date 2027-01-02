# Cambios

## ADDED Requirements

### Requirement: Eliminar las dudas

Quien creó el formulario debe (MUST) poder eliminar una duda con su respuesta, o todas a la vez, después de confirmarlo. Las respuestas del formulario no se deben (MUST NOT) tocar. No se debe (MUST NOT) eliminar ninguna que no se le haya contado. Si la instalación no deja eliminar respuestas, tampoco se deben (MUST NOT) poder eliminar dudas.

#### Scenario: Alguien pide que se borren sus datos

- **GIVEN** una duda respondida, con el correo de quien la envió
- **WHEN** quien creó el formulario pulsa «Eliminar» debajo de ella y lo confirma
- **THEN** no está en ningún sitio, tampoco en «Mis envíos» de quien preguntó

#### Scenario: Llega otra mientras se decide

- **GIVEN** dos dudas, y quien creó el formulario a punto de eliminarlas todas desde «Ajustes»
- **WHEN** llega otra y después lo confirma
- **THEN** no se elimina ninguna, y lee que ha cambiado cuántas hay

#### Scenario: Quien sólo las responde

- **GIVEN** alguien que puede responder las dudas y no creó el formulario
- **WHEN** abre «Dudas»
- **THEN** no puede eliminarlas

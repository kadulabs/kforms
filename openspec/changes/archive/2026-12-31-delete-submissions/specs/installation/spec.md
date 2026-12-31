# installation

## ADDED Requirements

### Requirement: Impedir que se eliminen respuestas

Quien administra la instalación debe (MUST) poder impedir que se eliminen respuestas, con una opción. Al principio se deben (MUST) poder eliminar.

#### Scenario: Hay que conservarlas

- **GIVEN** una instalación con `DELETE_SUBMISSIONS=no`
- **WHEN** quien creó un formulario abre una respuesta, o los ajustes
- **THEN** no hay ningún botón para eliminar, y en Ajustes lee que la universidad no lo permite
- **AND** el servidor rechaza una petición preparada a mano

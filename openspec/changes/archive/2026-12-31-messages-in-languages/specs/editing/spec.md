# editing

## ADDED Requirements

### Requirement: Acordarse de los mensajes de los ajustes

Al traducir un formulario a un idioma, quien edita debe (MUST) saber si algún mensaje de los ajustes no está en él, y poder ir a escribirlo.

#### Scenario: Falta el mensaje al terminar

- **GIVEN** un formulario con un mensaje al terminar, sin traducir al inglés
- **WHEN** quien lo edita elige el inglés
- **THEN** lee que ese mensaje se traduce en los ajustes, y puede ir desde ahí
- **AND** cuando está traducido ya no lo lee

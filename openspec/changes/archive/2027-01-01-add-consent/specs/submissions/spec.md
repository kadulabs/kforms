# Cambios

## ADDED Requirements

### Requirement: Saber qué texto se aceptó

Al abrir una respuesta se debe (MUST) leer el texto que aceptó esa persona, que es el de la versión que respondió.

#### Scenario: Las bases han cambiado después

- **GIVEN** una respuesta enviada con unas bases, y otras publicadas más tarde
- **WHEN** alguien abre esa respuesta
- **THEN** lee las que se aceptaron, y no las de ahora

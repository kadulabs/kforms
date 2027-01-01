# Cambios

## ADDED Requirements

### Requirement: No leer una propuesta como si estuviera decidida

Si una respuesta de la unidad es para algunos estados, quien envió la solicitud sólo la debe (MUST) leer mientras está en uno de ellos.

#### Scenario: Todavía se está revisando

- **GIVEN** una ayuda en revisión, con un importe ya apuntado que es para cuando se acepte
- **WHEN** la abre quien la pidió
- **THEN** no lee ningún importe

#### Scenario: Ya está concedida

- **GIVEN** la misma ayuda
- **WHEN** la aceptan
- **THEN** quien la pidió lee el importe

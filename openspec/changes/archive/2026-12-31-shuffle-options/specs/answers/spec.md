# answers

## ADDED Requirements

### Requirement: Opciones que no pueden ir juntas

Una respuesta con «Ninguna de las anteriores» o «Todas las anteriores» y otra opción más no debe (MUST NOT) valer. Sola, debe (MUST) valer aunque la pregunta pida un mínimo mayor.

#### Scenario: Llega con otra

- **WHEN** un programa envía «Ninguna de las anteriores» junto con otra opción
- **THEN** la respuesta se rechaza, y se dice qué pregunta es

#### Scenario: Se piden al menos dos

- **GIVEN** una pregunta en la que hay que marcar al menos dos
- **WHEN** alguien marca sólo «Ninguna de las anteriores»
- **THEN** la respuesta vale

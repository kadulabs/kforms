# filling

## ADDED Requirements

### Requirement: Un formulario cerrado

Al abrir un formulario que ya no recibe respuestas se debe (MUST) decir, con su título y con quién contactar, si lo dice. No se deben (MUST NOT) dar sus
preguntas.

#### Scenario: Llegar tarde

- **GIVEN** un formulario cerrado con el contacto `aulas@example.org`
- **WHEN** alguien abre su dirección
- **THEN** ve su título, que ya no recibe respuestas y ese contacto

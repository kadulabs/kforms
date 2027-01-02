# Cambios

## ADDED Requirements

### Requirement: Una sola vez, aunque se empiece dos

Si el formulario admite una respuesta por persona, no se debe (MUST NOT) guardar una segunda, aunque se haya empezado mientras se enviaba la primera.

#### Scenario: En dos ventanas

- **GIVEN** alguien que empieza otra vez en una ventana justo cuando está enviando en otra
- **WHEN** envía la segunda
- **THEN** no se guarda, y lee que ya había respondido

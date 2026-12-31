# own-submissions

## ADDED Requirements

### Requirement: Con tiempo máximo no se cambia

Un envío de un formulario con tiempo máximo no se debe (MUST NOT) poder cambiar, y quien lo configura debe (MUST) leer por qué.

#### Scenario: Se pone un tiempo máximo

- **GIVEN** un formulario que permite cambiar lo enviado
- **WHEN** quien lo creó pone un tiempo máximo
- **THEN** la opción de cambiar lo enviado deja de estar marcada, y dice que con tiempo máximo no se puede

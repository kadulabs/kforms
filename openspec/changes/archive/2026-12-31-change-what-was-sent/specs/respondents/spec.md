# respondents

## ADDED Requirements

### Requirement: Permitir que se cambie lo enviado

Quien crea un formulario debe (MUST) poder permitir que se cambie lo enviado. Sólo tiene efecto si el formulario pide la cuenta y no es anónimo, y mientras no
pueda tenerlo se debe (MUST) decir por qué.

#### Scenario: Al principio

- **WHEN** alguien crea un formulario
- **THEN** lo que se envía no se puede cambiar

#### Scenario: En un formulario anónimo

- **GIVEN** un formulario que permite cambiar lo enviado
- **WHEN** quien lo creó lo hace anónimo
- **THEN** la opción deja de estar marcada y lee por qué, y vuelve a estarlo si deja de ser anónimo

# Cambios

## ADDED Requirements

### Requirement: Saber con qué versión se respondió

Si el formulario ha cambiado desde que se envió una respuesta, al abrirla se debe (MUST) decir con qué versión se rellenó. Quien edita el formulario debe (MUST) poder ver cómo era.

#### Scenario: De una versión anterior

- **GIVEN** una respuesta a la primera versión de un formulario que ya va por la tercera
- **WHEN** quien lo edita la abre
- **THEN** pone que es de la versión 1, con un enlace para verla

#### Scenario: La de ahora

- **GIVEN** un formulario que no ha cambiado
- **WHEN** alguien abre una respuesta
- **THEN** no pone nada de la versión

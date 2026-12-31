## ADDED Requirements

### Requirement: Una instalación de prueba tiene ejemplos

Una instalación de prueba debe (MUST) tener formularios de ejemplo, que se pueden rellenar nada más instalarla. Una de producción no los debe
(MUST NOT) tener.

#### Scenario: Recién instalada

- **WHEN** alguien instala una de prueba y abre su dirección
- **THEN** ve una lista con los formularios de ejemplo

#### Scenario: En producción

- **WHEN** alguien instala una de producción
- **THEN** no hay ningún formulario

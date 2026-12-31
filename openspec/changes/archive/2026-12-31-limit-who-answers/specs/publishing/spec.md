# publishing

## ADDED Requirements

### Requirement: Un formulario limitado, en la página de inicio

Un formulario limitado a unas personas y grupos sólo debe (MUST) salir en la página de inicio a quien está en la lista, después de entrar.

#### Scenario: Dos personas

- **GIVEN** un formulario que sale en la página de inicio y está limitado a un grupo
- **WHEN** la abre alguien del grupo que ha entrado, y también alguien que no ha entrado
- **THEN** la primera persona lo ve en la lista, y la segunda no

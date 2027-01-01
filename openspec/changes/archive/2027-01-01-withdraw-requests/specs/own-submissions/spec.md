# Cambios

## ADDED Requirements

### Requirement: Retirar una solicitud

Quien envió una solicitud debe (MUST) poder retirarla mientras no esté aceptada ni denegada, con su cuenta o con su enlace, aunque el formulario esté cerrado, si sus ajustes lo permiten. Antes debe (MUST) leer que lo que respondió no se borra. Puede explicar por qué. Después no la puede cambiar ni corregir.

#### Scenario: Ya no necesita la sala

- **GIVEN** una solicitud recibida
- **WHEN** quien la envió la retira y explica por qué
- **THEN** lee que está retirada, y quien la revisa lee lo que explica

#### Scenario: La acaban de aceptar

- **GIVEN** alguien que va a retirar una solicitud
- **WHEN** la aceptan antes de que lo confirme
- **THEN** no se retira, y lee que está aceptada

#### Scenario: El formulario no lo permite

- **GIVEN** una solicitud cuyos ajustes no dejan retirarla
- **WHEN** quien la envió la abre
- **THEN** no se le ofrece, y ve a quién escribir

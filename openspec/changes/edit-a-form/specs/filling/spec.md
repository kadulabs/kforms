# filling

## ADDED Requirements

### Requirement: De quién es y para quién

Antes de responder se debe (MUST) ver a quién va dirigido el formulario, quién es responsable y cómo se contacta, si lo dice.

#### Scenario: Un correo de contacto

- **GIVEN** un formulario con el contacto `aulas@example.org`
- **WHEN** alguien lo abre
- **THEN** lo ve, y al pulsarlo puede escribir

### Requirement: Una dirección antigua

Una dirección que un formulario tuvo mientras estaba publicado debe (MUST) seguir llevando a él, sin perder lo que estuviera a medias.

#### Scenario: Un cartel con la dirección de antes

- **GIVEN** un formulario publicado que ha cambiado de dirección
- **WHEN** alguien abre la antigua
- **THEN** llega al formulario, y el navegador enseña la nueva

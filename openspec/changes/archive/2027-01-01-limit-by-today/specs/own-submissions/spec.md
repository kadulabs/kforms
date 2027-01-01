# Cambios

## ADDED Requirements

### Requirement: Cambiar lo enviado cuando ha pasado el plazo

Al cambiar lo que se envió, un límite que depende del día debe (MUST) contar desde el día en que se envió por primera vez.

#### Scenario: Corregir un teléfono

- **GIVEN** una solicitud que se envió con 15 días de antelación, y han pasado diez
- **WHEN** su persona cambia el teléfono y no toca la fecha
- **THEN** se guarda

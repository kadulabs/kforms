# Cambios

## ADDED Requirements

### Requirement: Saber que ahora hace falta

Una pregunta que pasa a ser obligatoria por lo que se ha respondido se debe (MUST) marcar al momento como las demás, también para quien usa un lector de pantalla. Cuando deja de serlo, no debe (MUST NOT) quedar ningún error suyo.

#### Scenario: Escribe el correo después del error

- **GIVEN** alguien que ha intentado enviar sin correo ni teléfono, y lee que le falta el teléfono
- **WHEN** escribe su correo
- **THEN** el error desaparece

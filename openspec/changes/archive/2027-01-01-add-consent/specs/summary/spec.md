# Cambios

## ADDED Requirements

### Requirement: Cuántas personas han aceptado un texto

De una pregunta para aceptar un texto, el resumen debe (MUST) decir cuántas personas lo han aceptado, sin llamar «no» a las que no la han marcado.

#### Scenario: Una autorización optativa

- **GIVEN** diez respuestas, y cuatro con la autorización marcada
- **WHEN** alguien mira el resumen
- **THEN** pone que la han aceptado cuatro personas

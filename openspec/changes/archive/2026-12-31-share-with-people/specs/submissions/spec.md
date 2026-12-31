# Respuestas

## MODIFIED Requirements

### Requirement: Saber quién ha eliminado respuestas

Quien puede editar el formulario debe (MUST) poder ver quién ha eliminado respuestas, cuándo y cuántas, con su número si fue una. No debe (MUST NOT) quedar apuntado qué ponía ni quién la había enviado.

#### Scenario: Falta una

- **GIVEN** un formulario del que se eliminó una respuesta hace un mes
- **WHEN** quien lo puede editar abre Ajustes
- **THEN** lee quién la eliminó, qué día y qué número tenía

# Cambios

## ADDED Requirements

### Requirement: Con miles de respuestas

Lo que tarda en abrirse una respuesta o una página de la tabla no debe (MUST NOT) depender de cuántas notas, cambios de estado o correcciones tengan las demás. El servidor debe (MUST) pedir todo eso a la base de datos de una vez.

#### Scenario: Una encuesta a toda la universidad

- **GIVEN** un formulario con 20 000 respuestas
- **WHEN** quien lo gestiona abre la tabla
- **THEN** la ve en menos de un segundo en una máquina como las que se piden para instalarlo

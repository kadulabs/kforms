# Cambios

## ADDED Requirements

### Requirement: Elegir para qué estados es una pregunta de la unidad

En una solicitud, de cada pregunta de la unidad se debe (MUST) poder elegir para qué estados hace falta, entre aquellos en los que se pone a mano. En el editor se debe (MUST) leer en la propia pregunta. Si se quita un estado, deja de hacer falta para él.

#### Scenario: El importe, para conceder

- **GIVEN** una solicitud con «Importe concedido» para la unidad
- **WHEN** alguien marca que hace falta para «Aceptada»
- **THEN** en la pregunta se lee que hace falta para «Aceptada»

#### Scenario: Se quita el estado

- **GIVEN** una pregunta que hace falta para «Concedida en parte»
- **WHEN** alguien quita ese estado
- **THEN** la pregunta ya no hace falta para él, y el formulario se puede publicar

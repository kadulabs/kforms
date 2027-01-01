# Cambios

## ADDED Requirements

### Requirement: Para qué estados es lo que rellena la unidad

La definición debe (MUST) poder decir, en cada pregunta de la unidad, para qué estados de la solicitud es. No se debe (MUST NOT) poder publicar si alguno no existe, o si no lo pone quien revisa. Si el formulario no es una solicitud, no cuenta.

#### Scenario: Un estado que no está

- **GIVEN** una pregunta que es para un estado `granted` que el formulario no tiene
- **WHEN** alguien lo quiere publicar
- **THEN** no puede, y lee qué pregunta hay que corregir

# Cambios

## ADDED Requirements

### Requirement: El día de la semana en su idioma

El día de la semana de una fecha se debe (MUST) escribir en el idioma en que está el documento.

#### Scenario: Un documento en gallego

- **GIVEN** un documento en gallego con una fecha escrita con su día de la semana
- **WHEN** se abre el de un envío
- **THEN** pone «sábado, 2 de xaneiro de 2027»

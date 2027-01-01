# Cambios

## ADDED Requirements

### Requirement: Descargar en qué está cada solicitud

En las descargas de una solicitud debe (MUST) ir el estado de cada una, desde cuándo está en él y lo último que se ha escrito. En la de datos para programas deben (MUST) ir todos los cambios, sin decir quién los hizo.

#### Scenario: Las ayudas aceptadas

- **GIVEN** una solicitud de ayudas con varias resueltas
- **WHEN** alguien la descarga en una hoja de cálculo
- **THEN** filtra por la columna «Estado», y se queda con las aceptadas

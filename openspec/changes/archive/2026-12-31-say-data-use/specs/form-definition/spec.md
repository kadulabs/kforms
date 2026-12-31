# Cambios

## ADDED Requirements

### Requirement: Para qué son los datos

Un formulario debe (MUST) poder decir para qué son los datos que pide y cuánto tiempo se guardan. Cada cosa se puede dejar en blanco, y se puede traducir.

#### Scenario: Se guarda en un fichero

- **GIVEN** un formulario que dice que sus datos son para organizar un taller y se guardan hasta final de curso
- **WHEN** se exporta y se vuelve a leer
- **THEN** sigue diciendo las dos cosas

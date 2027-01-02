# Cambios

## ADDED Requirements

### Requirement: Un límite no es un resultado

El menor y el mayor de varias cosas no deben (MUST NOT) dar ningún resultado si todo lo que depende de las respuestas está en blanco, aunque en la fórmula haya también un número escrito.

#### Scenario: No pasar de una cantidad, sin nada respondido

- **GIVEN** un cálculo que es el menor entre los gastos y 600
- **WHEN** nadie ha puesto todavía los gastos
- **THEN** el cálculo no da nada
- **AND** con 800 € de gastos, da 600

# Cambios

## ADDED Requirements

### Requirement: Elegir una columna en una fórmula

Al escribir un cálculo, debajo de cada tabla que va antes se deben (MUST) ofrecer sus columnas. Si una columna se usa sin juntar sus filas, se debe (MUST) decir con qué funciones se juntan.

#### Scenario: Multiplicar una columna

- **GIVEN** una tabla de gastos con la columna «Importe»
- **WHEN** alguien escribe `[Gastos: Importe] * 2`
- **THEN** lee que ahí hay un número en cada fila, y que lo junte con `SUMA` o con otra función

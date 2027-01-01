# Cambios

## ADDED Requirements

### Requirement: Una tabla de filas

Una pregunta debe (MUST) poder ser una tabla, con entre una y diez columnas, cada una con su nombre y su tipo, y con un mínimo y un máximo de filas que no pase de cien. Dos columnas no deben (MUST NOT) llamarse igual.

#### Scenario: Una columna sin nombre

- **GIVEN** una tabla con una columna sin nombre
- **WHEN** se intenta publicar
- **THEN** dice en qué columna falta, y no se publica

#### Scenario: Una columna de un tipo que no cabe

- **WHEN** se abre una definición con una columna de tipo «escala por filas»
- **THEN** dice qué columna está mal, y no se abre

### Requirement: Qué filas cuentan

Una fila en blanco debe (MUST) tratarse como si no estuviera. Una columna obligatoria lo debe (MUST) ser sólo en las filas que tienen algo. Si la tabla no es obligatoria, se debe (MUST) poder dejar entera en blanco aunque tenga un mínimo de filas.

#### Scenario: Una fila de más

- **GIVEN** una tabla con una columna obligatoria
- **WHEN** alguien rellena dos filas y deja la tercera en blanco
- **THEN** se envía, y llegan dos

#### Scenario: Menos de las que se piden

- **GIVEN** una tabla con un mínimo de tres filas, que no es obligatoria
- **WHEN** alguien rellena una
- **THEN** no se envía, y lee que hacen falta tres

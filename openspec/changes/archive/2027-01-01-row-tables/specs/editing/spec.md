# Cambios

## ADDED Requirements

### Requirement: Decir qué tiene una tabla

De una tabla se debe (MUST) poder decir qué columnas tiene, qué se escribe en cada una y si es obligatoria, cuántas filas puede tener y cómo se llama cada fila. Al cambiar el tipo de una columna se debe (MUST) conservar su nombre.

#### Scenario: Una tabla de autores

- **GIVEN** una tabla recién añadida
- **WHEN** alguien escribe `autor` en «Cada fila es»
- **THEN** en el formulario pone «Añadir autor» y «Autor 1»

#### Scenario: Pegar los nombres de las columnas

- **GIVEN** una lista de cuatro nombres copiada de otro programa
- **WHEN** alguien la pega en una columna
- **THEN** hay una columna por cada línea

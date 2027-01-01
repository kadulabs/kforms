# Cambios

## ADDED Requirements

### Requirement: Rellenar una tabla

En una tabla siempre debe (MUST) haber una fila para escribir, y se deben (MUST) poder añadir más hasta el máximo. Al añadir una, el foco debe (MUST) ir a su primera casilla. Si no cabe como tabla, cada fila debe (MUST) verse como una ficha con el nombre de cada dato, sin moverse a los lados.

#### Scenario: Desde un móvil

- **GIVEN** una tabla de cuatro columnas en una pantalla de 320 píxeles
- **WHEN** alguien añade una fila
- **THEN** ve «Gasto 2» con sus cuatro datos uno debajo de otro, y escribe en el primero

#### Scenario: Ya no caben más filas

- **GIVEN** una tabla con un máximo de tres filas
- **WHEN** alguien añade la tercera
- **THEN** el botón ya no está, y lee que no caben más

### Requirement: Quitar una fila

Cada fila se debe (MUST) poder quitar si hay más que el mínimo, y vaciar si no. La que tenía algo escrito se debe (MUST) poder recuperar en su sitio, con lo que tenía.

#### Scenario: Quitar la que no era

- **GIVEN** una tabla con tres gastos
- **WHEN** alguien quita el segundo y pulsa «Deshacer»
- **THEN** vuelve a estar el segundo, con lo que tenía

### Requirement: Lo que está mal en una tabla

Lo que está mal en una fila se debe (MUST) decir en su casilla, con las mismas palabras que en una pregunta de ese tipo. Lo que sólo falta no se debe (MUST NOT) decir hasta que se intenta seguir.

#### Scenario: Un importe que no es un número

- **GIVEN** alguien que ha escrito «cien» en el importe del segundo gasto
- **WHEN** pasa a la pregunta siguiente
- **THEN** lee en esa casilla que tiene que escribir un número

#### Scenario: Seguir con una casilla sin rellenar

- **GIVEN** un gasto sin concepto, que es obligatorio
- **WHEN** alguien pulsa «Siguiente»
- **THEN** no avanza, se dice cuántas casillas hay por corregir, y el enlace lleva a la primera

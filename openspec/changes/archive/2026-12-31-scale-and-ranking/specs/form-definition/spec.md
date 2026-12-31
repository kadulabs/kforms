# form-definition

## ADDED Requirements

### Requirement: Escalas por filas y listas para ordenar

La definición debe (MUST) admitir una escala, con varias filas y hasta siete opciones iguales para todas, y una lista de opciones para poner en orden.

#### Scenario: Más opciones de las que caben

- **WHEN** alguien quiere publicar una escala con ocho opciones
- **THEN** no puede, y se dice en qué pregunta está el error

#### Scenario: Dos filas con el mismo identificador

- **WHEN** alguien usa un documento con una escala que repite el identificador de una fila
- **THEN** se rechaza, y se dice dónde está cada una

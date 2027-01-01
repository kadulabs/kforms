# Cambios

## ADDED Requirements

### Requirement: Calcular con las filas de una tabla

Una fórmula debe (MUST) poder sumar una columna de una tabla, hacer su media, saber el mayor y el menor, y contar las filas. Una columna sola no debe (MUST NOT) valer como un número. Una fila a medias no debe (MUST NOT) impedir que se calcule con las casillas que están bien.

#### Scenario: El total de tres gastos

- **GIVEN** una tabla de gastos, y debajo una pregunta que suma sus importes
- **WHEN** alguien escribe 45,10 €, 60,20 € y deja en blanco el importe del tercero
- **THEN** sale 105,30 €

#### Scenario: Una fila sin terminar

- **GIVEN** esa misma tabla, donde el concepto es obligatorio
- **WHEN** alguien ha escrito el importe de la segunda fila, y todavía no su concepto
- **THEN** el total ya la cuenta

#### Scenario: Una tabla en blanco

- **WHEN** nadie ha rellenado ninguna fila
- **THEN** el total queda sin responder, y el número de filas es 0

# Cambios

## ADDED Requirements

### Requirement: Una plantilla que hace las cuentas

Entre las plantillas debe (MUST) haber una para justificar los gastos de un viaje, que sume las facturas y los kilómetros y diga cuánto queda por pagar.

#### Scenario: Dos facturas y un trayecto

- **GIVEN** un formulario creado con esa plantilla
- **WHEN** alguien pone dos facturas de 120,50 € y 19,50 €, un trayecto de 100 kilómetros y un adelanto de 100 €
- **THEN** lee que en total son 166 €, y que quedan 66 € por pagarle

#### Scenario: Le han adelantado de más

- **GIVEN** esas mismas facturas
- **WHEN** el adelanto es de 200 €
- **THEN** lee un aviso de que tendrá que devolver la diferencia

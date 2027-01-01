# Cambios

## ADDED Requirements

### Requirement: Un límite según el día en que se responde

El mínimo y el máximo de una fecha deben (MUST) poder ser el día en que se responde, con unos días antes o después. El día debe (MUST) ser el de la zona horaria de la instalación. Lo que se envió bien debe (MUST) seguir bien cuando se lee más tarde.

#### Scenario: Con quince días de antelación

- **GIVEN** una fecha que tiene que ser desde 15 días después del día en que se responde
- **WHEN** alguien responde el 10 de marzo que es para el 24
- **THEN** no se admite, y lee que la primera fecha posible es el 25 de marzo

#### Scenario: Empieza antes de medianoche

- **GIVEN** alguien que elige el primer día posible a las 23:50
- **WHEN** lo envía a las 00:10
- **THEN** se admite

#### Scenario: Se lee un mes después

- **GIVEN** una reserva que se hizo para el día siguiente
- **WHEN** quien la recibe la abre un mes después
- **THEN** ve la respuesta entera, como se envió

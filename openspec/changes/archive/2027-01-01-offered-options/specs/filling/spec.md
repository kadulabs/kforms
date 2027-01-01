# Cambios

## ADDED Requirements

### Requirement: Sólo lo que se puede elegir

Quien responde sólo debe (MUST) ver las opciones que se ofrecen con lo que ha respondido. Si cambia la otra respuesta y lo que había elegido ya no se ofrece, la pregunta debe (MUST) quedar sin responder.

#### Scenario: Cambia de campus

- **GIVEN** alguien que ha elegido el campus norte y sus laboratorios
- **WHEN** elige el campus sur
- **THEN** ve los edificios del sur, sin ninguno marcado

#### Scenario: Vuelve al de antes

- **GIVEN** alguien que había elegido los laboratorios del campus norte y ha cambiado al sur
- **WHEN** vuelve a elegir el campus norte
- **THEN** los laboratorios siguen marcados

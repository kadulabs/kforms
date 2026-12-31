# respondents

## ADDED Requirements

### Requirement: Saber el plazo

Quien responde debe (MUST) saber hasta cuándo puede enviarlo, si hay una fecha, y quien llega antes de que se abra, cuándo podrá.

#### Scenario: Todavía no se ha abierto

- **GIVEN** un formulario que se abre el lunes a las 9:00
- **WHEN** alguien lo abre el domingo
- **THEN** lee cuándo se abre y cuándo se cierra, y ninguna pregunta

#### Scenario: Hay una fecha de cierre

- **WHEN** alguien empieza a rellenar un formulario que se cierra en una fecha
- **THEN** lee la fecha y la hora desde el primer paso

#### Scenario: Se acaba el plazo mientras se rellena

- **GIVEN** alguien que está rellenando un formulario
- **WHEN** pasa la hora de cierre, y después pulsa «Enviar»
- **THEN** no se guarda nada, y se le dice que se ha cerrado

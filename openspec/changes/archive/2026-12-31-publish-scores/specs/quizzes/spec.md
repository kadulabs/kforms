# Cambios

## ADDED Requirements

### Requirement: Cuándo se ve la nota

Quien edita un cuestionario debe (MUST) poder elegir si quien responde ve su nota al enviar o cuando se publique. Lo que corrige una persona, puntos y comentarios, no se debe (MUST NOT) mandar a quien respondió hasta que se publique su nota. Si no todas las personas van a poder leerla, quien edita debe (MUST) leer por qué.

#### Scenario: Un examen con dos turnos

- **GIVEN** un cuestionario en el que la nota se ve cuando se publique
- **WHEN** alguien del primer turno lo envía
- **THEN** lee que su nota se publicará más adelante, y en lo que recibe su navegador no está si ha acertado

#### Scenario: Sin cuenta

- **WHEN** quien edita elige que la nota se vea más adelante, y el formulario no pide la cuenta
- **THEN** lee que sólo la podrá leer quien haya respondido con su cuenta

## MODIFIED Requirements

### Requirement: Saber antes de empezar si se verá la nota

Quien abre un cuestionario debe (MUST) leer cuántos puntos hay en total y si verá su nota al enviar o más adelante. Si no todas las personas responden las mismas preguntas, no se debe (MUST NOT) decir un total.

#### Scenario: Abre la dirección

- **GIVEN** un cuestionario de 10 puntos en el que se ve la nota
- **WHEN** alguien lo abre
- **THEN** lee «10 puntos en total. Al enviar ves la tuya.»

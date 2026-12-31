# Cambios

## MODIFIED Requirements

### Requirement: Calcular la nota

Al enviar un cuestionario se deben (MUST) sumar los puntos de cada pregunta, con la versión que se respondió. Una pregunta que se puntúa por partes debe (MUST) dar los puntos de las acertadas. Lo que no se responde vale 0. Sólo cuentan las preguntas que le han salido a esa persona.

#### Scenario: Marca una de más

- **GIVEN** una pregunta de varias opciones que vale 2 puntos por partes, con dos correctas
- **WHEN** alguien marca las dos correctas y otra que no lo es
- **THEN** tiene 1 punto

#### Scenario: Lo escribe a su manera

- **GIVEN** una pregunta de texto cuya correcta es «Ficha de seguridad»
- **WHEN** alguien escribe «ficha de seguridad.»
- **THEN** está acertada

#### Scenario: Se cambia la correcta y se vuelve a publicar

- **GIVEN** alguien que ya ha enviado un cuestionario
- **WHEN** quien lo creó cambia una respuesta correcta y lo publica, sin pedir que se corrija otra vez
- **THEN** esa persona tiene la nota que tenía

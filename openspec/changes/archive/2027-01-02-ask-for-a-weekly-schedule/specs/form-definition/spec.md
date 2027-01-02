# Cambios

## ADDED Requirements

### Requirement: Un horario de cada semana

Una pregunta debe (MUST) poder ser un horario: un primer día, un último y hasta 30 franjas de la semana, cada una con su día y sus horas. Debe (MUST) poder decir entre qué fechas está, qué días de la semana y a qué horas, y qué días no se cuentan y por qué. Entre los dos días no debe (MUST NOT) haber más de un año.

#### Scenario: Dos franjas que coinciden

- **GIVEN** un horario con los lunes de 10:00 a 12:00
- **WHEN** alguien añade los lunes de 11:00 a 13:00
- **THEN** no se envía, y lee que coincide con otras horas de ese día

#### Scenario: Un día que no se cuenta sin su fecha

- **GIVEN** un horario donde no se cuenta «Navidad», sin decir cuándo es
- **WHEN** se intenta publicar
- **THEN** dice que falta la fecha de «Navidad», y no se publica

### Requirement: Las fechas de un horario

Las fechas deben (MUST) salir del periodo, de sus franjas y de los días que no se contaban en la versión que se respondió. Si no sale ninguna, no se debe (MUST NOT) poder enviar. No se guardan con la respuesta.

#### Scenario: Sólo en vacaciones

- **GIVEN** un horario donde no se cuenta Semana Santa
- **WHEN** alguien pide sólo los martes de esa semana
- **THEN** no se envía, y lee que no sale ningún día

#### Scenario: Se añade un festivo después

- **GIVEN** una respuesta con 15 sesiones
- **WHEN** se publica otra versión con un festivo más
- **THEN** esa respuesta sigue teniendo 15

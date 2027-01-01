# Cambios

## ADDED Requirements

### Requirement: Una hora del día

Una pregunta de hora debe (MUST) admitir una hora de 00:00 a 23:59, y poder decir desde cuál y hasta cuál. Se debe (MUST) guardar siempre con dos cifras en la hora y en los minutos, sin zona horaria.

#### Scenario: Con una sola cifra

- **WHEN** se responde `9:30` a una pregunta de hora
- **THEN** se guarda `09:30`

#### Scenario: Demasiado tarde

- **GIVEN** una pregunta que admite de 09:00 a 18:30
- **WHEN** se responde `19:00`
- **THEN** el mensaje es «La hora máxima es 18:30.»

#### Scenario: Una hora que no existe

- **WHEN** se responde `24:10`
- **THEN** no se acepta

### Requirement: De qué es un número

Una pregunta de número debe (MUST) poder decir de qué es, con un texto corto que se lee detrás del número en los mensajes y en las respuestas. Ese texto no debe (MUST NOT) formar parte de la respuesta, que es un número.

#### Scenario: Pasarse de un importe

- **GIVEN** una pregunta en euros con máximo 3000
- **WHEN** se responde 3500
- **THEN** el mensaje es «El máximo es 3000 €.»

#### Scenario: Leer un importe con céntimos

- **GIVEN** una respuesta de 1200,5 a esa pregunta
- **WHEN** alguien la lee
- **THEN** pone «1200,50 €»

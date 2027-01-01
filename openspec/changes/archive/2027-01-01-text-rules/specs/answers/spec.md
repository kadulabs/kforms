# Cambios

## ADDED Requirements

### Requirement: Cómo tiene que ser un texto

Una pregunta de texto debe (MUST) poder admitir sólo cifras, o sólo lo que empieza por unos textos, acaba en ellos, los lleva o no los lleva. Una de correo debe (MUST) poder decir en qué acaba. Deben (MUST) dar igual las mayúsculas. El mensaje debe (MUST) decir cómo tiene que ser.

#### Scenario: Un correo de otro sitio

- **GIVEN** una pregunta de correo que tiene que acabar en `example.org`
- **WHEN** alguien escribe `ana@another-example.org`
- **THEN** no se admite, y lee que tiene que acabar en «example.org»

#### Scenario: Un número escrito en grupos

- **GIVEN** una pregunta que sólo admite cifras, nueve exactamente
- **WHEN** alguien escribe `001 234 567`
- **THEN** se admite, y se guarda `001234567`

#### Scenario: Una respuesta correcta que no se puede escribir

- **GIVEN** un cuestionario con una pregunta que sólo admite cifras, y cuya respuesta correcta es «cuatro»
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y se dice qué pregunta es

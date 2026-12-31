# submissions

## ADDED Requirements

### Requirement: Saber cuánto se ha tardado en responder

De cada respuesta se debe (MUST) guardar cuándo se empezó. Al abrirla se debe (MUST) leer cuánto se tardó, y las descargas deben (MUST) decir cuándo se empezó. Si no se sabe, no se
debe (MUST NOT) poner nada en su lugar.

#### Scenario: Seis minutos

- **GIVEN** alguien que ha enviado su respuesta seis minutos después de abrir el formulario
- **WHEN** se abre esa respuesta
- **THEN** pone que tardó 6 minutos

#### Scenario: Con tiempo máximo

- **GIVEN** un formulario con tiempo máximo
- **WHEN** se abre una de sus respuestas
- **THEN** se cuenta desde que se pulsó «Empezar»

#### Scenario: Cuándo se empezaron, en una descarga

- **WHEN** se descargan las respuestas
- **THEN** hay una columna con cuándo se empezó cada una

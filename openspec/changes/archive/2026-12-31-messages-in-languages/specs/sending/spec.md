# sending

## ADDED Requirements

### Requirement: El mensaje al terminar, en el idioma de quien responde

Lo que quien pregunta dice al terminar debe (MUST) leerse en el idioma en que se ha respondido, también en la copia por correo. Si no está traducido, se debe (MUST) leer en el idioma original del formulario.

#### Scenario: Está en inglés

- **GIVEN** un formulario que se ofrece en inglés, con su mensaje traducido
- **WHEN** alguien lo responde en inglés
- **THEN** lee en inglés el mensaje de quien pregunta, en la página y en la copia

#### Scenario: Falta en catalán

- **GIVEN** un formulario que se ofrece en catalán, con el mensaje sólo en castellano
- **WHEN** alguien lo responde en catalán
- **THEN** lee el mensaje en castellano, y un lector de pantalla lo dice con la voz de ese idioma

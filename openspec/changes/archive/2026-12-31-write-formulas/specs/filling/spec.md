# filling

## ADDED Requirements

### Requirement: Responder un formulario con fórmulas

Quien responde debe (MUST) ver las fórmulas dibujadas, con el color y el tamaño del texto, también al repasar lo que va a enviar. Quien usa un lector de pantalla o las escucha debe (MUST) oír cómo se leen. Si no se pueden
dibujar, se debe (MUST) ver cómo se leen.

#### Scenario: No cabe en el móvil

- **GIVEN** una fórmula más ancha que la pantalla
- **WHEN** alguien abre el formulario
- **THEN** la fórmula se mueve hacia los lados, también con el teclado, y la página no

#### Scenario: Se corta la conexión

- **GIVEN** un formulario con fórmulas
- **WHEN** no llega lo que las dibuja
- **THEN** en su lugar se lee «1 entre 2», y se puede responder

#### Scenario: Un formulario sin fórmulas

- **WHEN** alguien lo abre
- **THEN** no se descarga lo que las dibuja

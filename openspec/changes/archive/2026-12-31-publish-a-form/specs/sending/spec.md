# sending

## ADDED Requirements

### Requirement: Si se cierra mientras se rellena

Una respuesta que llega a un formulario cerrado no se debe (MUST NOT) guardar, y se debe (MUST) decir. Lo escrito debe (MUST) seguir en el navegador.

#### Scenario: Se cierra antes de enviar

- **GIVEN** alguien que está rellenando un formulario
- **WHEN** se cierra, y después pulsa «Enviar»
- **THEN** se le dice que ya no recibe respuestas y que la suya no se ha enviado
- **AND** lo escrito sigue ahí

#### Scenario: Ya había llegado

- **GIVEN** una respuesta que llegó, pero cuyo número no llegó al navegador
- **WHEN** el formulario se cierra y la persona vuelve a pulsar «Enviar»
- **THEN** ve el número de la primera vez

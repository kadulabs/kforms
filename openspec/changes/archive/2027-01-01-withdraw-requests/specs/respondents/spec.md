# Cambios

## MODIFIED Requirements

### Requirement: Una respuesta por persona

Un formulario que pide la cuenta debe (MUST) poder limitarse a una respuesta por persona, también si es anónimo. Repetir un envío que no se sabe si llegó no
debe (MUST NOT) contar como otra respuesta. Una solicitud retirada no debe (MUST NOT) contar, salvo que sea anónima.

#### Scenario: Ya había respondido

- **GIVEN** un formulario de una respuesta por persona
- **WHEN** lo abre alguien que ya lo ha respondido
- **THEN** la página le dice que ya lo respondió, y no puede volver a hacerlo

#### Scenario: Desde dos ventanas a la vez

- **WHEN** la misma persona envía dos respuestas distintas a la vez
- **THEN** se guarda una, y la otra se rechaza

#### Scenario: Se limita más tarde

- **GIVEN** un formulario que alguien ha respondido con su nombre
- **WHEN** quien lo creó lo limita a una por persona
- **THEN** esa persona ya no puede responder otra vez

#### Scenario: Ha retirado la suya

- **GIVEN** una solicitud que admite una por persona
- **WHEN** alguien retira la que había enviado y abre el formulario
- **THEN** puede enviar otra

# Cambios

## ADDED Requirements

### Requirement: Reconocer los datos de una persona en un documento

Al empezar con un documento, un hueco que se llama como un teléfono, un documento de identidad, un código postal, una cuenta bancaria o una página web se debe (MUST) entender como una pregunta de ese tipo. Si pide algo más, o es de una empresa, se debe (MUST) dejar como un texto.

#### Scenario: Un impreso con los datos de quien lo rellena

- **GIVEN** un impreso con «DNI, NIE o pasaporte: `____`» y «Teléfono: `____`»
- **WHEN** alguien lo elige para empezar
- **THEN** la primera es una pregunta de DNI o NIE que admite un pasaporte, y la segunda de teléfono

#### Scenario: El número de una empresa

- **GIVEN** un impreso con «NIF de la empresa: `____`»
- **WHEN** alguien lo elige para empezar
- **THEN** es una pregunta de texto

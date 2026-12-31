# filling

## ADDED Requirements

### Requirement: Marcar un nivel

Una valoración y una recomendación se deben (MUST) poder responder con el dedo, con el ratón y con el teclado, y deben (MUST) decir con palabras qué nivel se ha marcado. Si no son obligatorias, se
debe (MUST) poder quitar lo marcado.

#### Scenario: Con un lector de pantalla

- **GIVEN** una valoración de cinco estrellas en la que el 1 es «Muy mala»
- **WHEN** alguien llega a la primera
- **THEN** oye «1 de 5, Muy mala»

#### Scenario: La marcó sin querer

- **GIVEN** una valoración que no es obligatoria
- **WHEN** alguien pulsa «Desmarcar»
- **THEN** queda sin responder

#### Scenario: Once números en un móvil estrecho

- **WHEN** alguien abre una recomendación en un móvil de 320 píxeles de ancho
- **THEN** caben los once números, y cada uno se puede pulsar con el dedo

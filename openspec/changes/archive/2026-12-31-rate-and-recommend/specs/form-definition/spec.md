# form-definition

## ADDED Requirements

### Requirement: Preguntas de valoración y de recomendación

La definición debe (MUST) admitir preguntas de valoración, de 2 a 10 niveles y con estrellas, corazones o números, y de recomendación, siempre del 0 al 10. Las dos deben (MUST) poder decir qué
significa cada extremo.

#### Scenario: Demasiados niveles

- **WHEN** alguien usa un documento con una valoración de 12 niveles
- **THEN** se rechaza, y se dice en qué pregunta está el error

#### Scenario: Sin decir cuántos niveles

- **WHEN** una valoración no dice cuántos niveles tiene
- **THEN** son cinco estrellas

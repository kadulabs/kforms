# Cambios

## ADDED Requirements

### Requirement: Condiciones con varias cosas

Una condición debe (MUST) poder pedir varias cosas de las respuestas anteriores, y decir si se cumplen todas o basta una. De cada pregunta se debe (MUST) poder pedir una de sus respuestas, que esté entre dos límites, o que esté respondida o no.

#### Scenario: Una cantidad y una opción

- **GIVEN** una pregunta que aparece si el viaje cuesta 300 € o más y se va en avión
- **WHEN** alguien responde 300 y «En avión»
- **THEN** la pregunta aparece

#### Scenario: Falta una de las dos

- **GIVEN** esa misma pregunta
- **WHEN** alguien responde 300 y «En tren»
- **THEN** la pregunta no aparece, ni se envía

#### Scenario: Unos límites que no puede cumplir nadie

- **GIVEN** una condición con un mínimo mayor que su máximo, o que el máximo de la pregunta
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y se dice cuál de las condiciones es

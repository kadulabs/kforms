# Cambios

## ADDED Requirements

### Requirement: Elegir las columnas

Cada persona que ve las respuestas de un formulario debe (MUST) poder elegir qué columnas ve en la tabla, y deben (MUST) ser las mismas cuando vuelva. No debe (MUST NOT) cambiar lo que ven las demás, ni lo que se encuentra al buscar, ni lo que se descarga. El número, el estado y la nota deben (MUST) verse siempre.

#### Scenario: Sólo unas pocas

- **GIVEN** un formulario con ocho preguntas
- **WHEN** alguien deja marcadas la fecha y dos de ellas
- **THEN** la tabla tiene el número y esas tres columnas, también al volver otro día, y las demás personas las ven todas

#### Scenario: Buscar lo que no se ve

- **GIVEN** alguien que ha quitado la columna «Aula»
- **WHEN** busca «Aula 3»
- **THEN** sale la respuesta que lo dice

#### Scenario: Una pregunta nueva

- **GIVEN** alguien que ha quitado unas columnas
- **WHEN** se publica el formulario con una pregunta más
- **THEN** la columna de esa pregunta se ve

#### Scenario: Estaban en ese orden

- **GIVEN** una tabla en el orden de una columna
- **WHEN** alguien quita esa columna
- **THEN** quedan en el orden de siempre, con las más recientes primero

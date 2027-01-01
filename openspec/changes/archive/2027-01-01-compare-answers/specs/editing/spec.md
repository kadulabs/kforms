# Cambios

## ADDED Requirements

### Requirement: Comparar con otra respuesta

En las propiedades de una fecha, una hora o un número se debe (MUST) poder elegir la pregunta anterior con la que se compara, y leer un ejemplo de lo que vale. En las de la otra pregunta se debe (MUST) leer de cuáles es el límite.

#### Scenario: No antes que la ida

- **GIVEN** una pregunta con el día de ida y otra con el de vuelta
- **WHEN** alguien elige la de vuelta, pulsa «No antes que otra fecha» y pone un día después
- **THEN** lee que si en la ida se pone el 10 de marzo, en la vuelta vale desde el 11

#### Scenario: No hay con qué comparar

- **WHEN** antes no hay ninguna pregunta del mismo tipo
- **THEN** no se ofrece

#### Scenario: Duplicar las dos

- **GIVEN** un bloque con las dos preguntas
- **WHEN** alguien lo duplica
- **THEN** la vuelta de la copia se compara con la ida de la copia

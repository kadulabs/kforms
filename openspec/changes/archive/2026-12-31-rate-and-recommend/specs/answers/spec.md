# answers

## ADDED Requirements

### Requirement: Una valoración es uno de sus niveles

La respuesta a una valoración o a una recomendación debe (MUST) ser un número entero, y uno de los que se pueden marcar.

#### Scenario: Un nivel que no está

- **GIVEN** una valoración de cinco niveles
- **WHEN** un programa envía un 6, o un 3,5
- **THEN** la respuesta se rechaza, y se dice qué pregunta es

#### Scenario: Un cero en una recomendación

- **GIVEN** una recomendación obligatoria
- **WHEN** alguien marca el 0
- **THEN** cuenta como respondida

# Cambios

## ADDED Requirements

### Requirement: El resultado, al momento

Quien responde debe (MUST) ver el resultado de un cálculo en cuanto se puede saber, y su cambio cada vez que cambie una respuesta. No lo debe (MUST NOT) poder escribir. Si se pasa de un límite de la pregunta, se debe (MUST) decir sin esperar a enviar.

#### Scenario: Cambia las noches

- **GIVEN** alguien que lee un importe de 181,50 € con 3 noches
- **WHEN** pone 4 noches
- **THEN** lee 242 € con sus céntimos, sin pulsar nada

#### Scenario: El importe se pasa

- **GIVEN** un cálculo que no puede ser mayor de 600 €
- **WHEN** sale 605 €
- **THEN** lee debajo cuál es el máximo, y no puede enviar

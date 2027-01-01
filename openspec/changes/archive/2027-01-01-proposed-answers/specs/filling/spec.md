# Cambios

## MODIFIED Requirements

### Requirement: El resultado, al momento

Quien responde debe (MUST) ver el resultado de un cálculo en cuanto se puede saber, y su cambio cada vez que cambie una respuesta. No lo debe (MUST NOT) poder escribir, salvo que sea sólo una propuesta. Si se pasa de un límite de la pregunta, se debe (MUST) decir sin esperar a enviar.

#### Scenario: Cambia las noches

- **GIVEN** alguien que lee un importe de 181,50 € con 3 noches
- **WHEN** pone 4 noches
- **THEN** lee 242 € con sus céntimos, sin pulsar nada

#### Scenario: El importe se pasa

- **GIVEN** un cálculo que no puede ser mayor de 600 €
- **WHEN** sale 605 €
- **THEN** lee debajo cuál es el máximo, y no puede enviar

## ADDED Requirements

### Requirement: Cambiar lo que se propone

Lo que sólo se propone debe (MUST) salir ya escrito en su campo, y decir que se puede cambiar. Mientras nadie lo cambie, debe (MUST) seguir a las demás respuestas. Si alguien escribe otra cosa, se debe (MUST) quedar la suya, y debajo se debe (MUST) leer lo que salía, con un botón para volver a ello. En blanco, vuelve lo calculado.

#### Scenario: El hotel costó más

- **GIVEN** un importe propuesto de 181,50 €
- **WHEN** alguien escribe 200 y después cambia las noches
- **THEN** el importe sigue siendo 200, y debajo lee lo que sale ahora

#### Scenario: Volver a lo calculado

- **GIVEN** alguien que ha escrito otro importe
- **WHEN** pulsa «Usarlo»
- **THEN** en el campo está lo calculado, y vuelve a cambiar con las noches

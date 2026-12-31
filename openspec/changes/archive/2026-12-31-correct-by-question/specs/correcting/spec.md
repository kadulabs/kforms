# Cambios

## ADDED Requirements

### Requirement: Corregir por pregunta

Quien ve las respuestas de un cuestionario debe (MUST) poder leer seguidas todas las que tiene una pregunta, y poner en cada una sus puntos y un comentario. Debe (MUST) ver qué preguntas hay y cuántas respuestas le faltan a cada una. La que se corrige no debe (MUST NOT) cambiar de sitio ni desaparecer mientras se está en esa pregunta.

#### Scenario: Una pregunta de toda la clase

- **GIVEN** un cuestionario con treinta respuestas a una pregunta abierta, y seis por corregir
- **WHEN** alguien abre **Corregir**
- **THEN** ve esas seis, y al poner los puntos de cada una lee cuántas quedan

#### Scenario: La pregunta ha cambiado

- **GIVEN** un cuestionario en el que ha cambiado la respuesta correcta de una pregunta
- **WHEN** alguien la abre en **Corregir**
- **THEN** cada respuesta está corregida con la versión que se respondió, y las de la anterior lo dicen

### Requirement: Corregir sin saber de quién es

Al corregir por pregunta no se debe (MUST NOT) ver quién ha enviado cada respuesta, ni en el nombre de sus ficheros, hasta que se pida. Su orden no debe (MUST NOT) decir quién las ha enviado ni cuándo, y debe (MUST) ser siempre el mismo.

#### Scenario: Se deja a medias

- **GIVEN** alguien que ha corregido la mitad de las respuestas a una pregunta
- **WHEN** vuelve al día siguiente
- **THEN** cada una tiene el mismo número que tenía, y no ve ningún nombre

#### Scenario: Hace falta saberlo

- **WHEN** quien corrige marca «Ver de quién es cada una»
- **THEN** lee el nombre de cada persona, que lleva a todo lo que respondió, y al pasar a otra pregunta ya no se ve

### Requirement: Ver qué se ha respondido a lo que se corrige solo

En una pregunta que se corrige sola se deben (MUST) ver juntas las respuestas que dicen lo mismo, con cuántas personas las han puesto, separadas en no acertadas, en parte y acertadas. Las que tienen los puntos cambiados a mano deben (MUST) ir aparte.

#### Scenario: Muchas personas fallan igual

- **GIVEN** una pregunta con cuatro personas que han escrito «hoja de seguridad», con mayúsculas o sin ellas
- **WHEN** quien corrige la abre
- **THEN** lee «hoja de seguridad» una sola vez, la primera de las no acertadas, y que son 4 personas

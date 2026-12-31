# Cambios

## ADDED Requirements

### Requirement: Las notas de un cuestionario, sin decir de quién son

Con los resultados de un cuestionario se debe (MUST) poder publicar el reparto de las notas, los aciertos de cada pregunta y cuál es la correcta. Cada cosa se elige aparte y empieza sin marcar. El
reparto sólo se debe (MUST) poder publicar con diez notas o más, todas terminadas. No se debe (MUST NOT) decir la nota más alta, la más baja, ni nada con lo que se sepa la de una persona.

#### Scenario: Cuenta cómo ha ido un examen

- **GIVEN** un cuestionario cerrado con treinta notas terminadas
- **WHEN** quien lo edita marca el reparto y los aciertos, y publica
- **THEN** cualquiera que tenga la dirección ve cuántas personas hay en cada tramo y cuántas aciertan cada pregunta

#### Scenario: Falta una nota por corregir

- **GIVEN** un cuestionario con una nota a la que le falta algo
- **WHEN** alguien va a publicar los resultados
- **THEN** no puede marcar el reparto, y lee por qué

#### Scenario: Nadie ha marcado la correcta

- **WHEN** alguien abre los resultados publicados
- **THEN** ni en la página ni en lo que recibe su navegador está cuál es la correcta

#### Scenario: El formulario sigue abierto

- **WHEN** quien lo edita va a marcar cuál es la correcta
- **THEN** lee que quien no haya respondido la sabrá antes

#### Scenario: Se corrige algo después de publicar

- **GIVEN** unas notas publicadas, y ninguna respuesta nueva
- **WHEN** se corrige una respuesta y se vuelve a publicar
- **THEN** el reparto es el de las notas de ahora

# Cambios

## MODIFIED Requirements

### Requirement: Decir en papel lo que en la pantalla pasa solo

Cuando una página, un bloque o una pregunta dependen de lo que se ha respondido, la hoja debe (MUST) decir de qué, con el número de cada pregunta. Al final de una página debe (MUST) decir en qué pregunta se sigue, si no es en la siguiente. Los límites de una respuesta deben (MUST) estar escritos junto a la pregunta.

#### Scenario: Una pregunta que no es para todos

- **GIVEN** una pregunta que sólo aparece con una respuesta de la 6
- **WHEN** se imprime
- **THEN** encima pone que se responda sólo si en la 6 se ha marcado esa respuesta

#### Scenario: Una respuesta que lleva a otra página

- **GIVEN** una pregunta con una respuesta que lleva a otra página y otra que termina el formulario
- **WHEN** se imprime
- **THEN** al final de su página pone a qué pregunta se pasa con la primera, y que con la segunda no hace falta seguir

#### Scenario: Un fichero o un vídeo

- **WHEN** se imprime una pregunta en la que se adjunta un fichero, o que lleva un vídeo
- **THEN** pone que el fichero se adjunte a las hojas con el número de la pregunta, y dónde se puede ver el vídeo y qué se dice en él

#### Scenario: Una pregunta con dos condiciones

- **GIVEN** una pregunta que aparece si en la 1 se ha puesto 300 € o más y en la 2 se ha marcado «En avión»
- **WHEN** se imprime
- **THEN** encima se leen las dos cosas, con el número de cada pregunta

#### Scenario: Un límite que es otra respuesta

- **GIVEN** un día que tiene que ser como tarde 15 días antes que el de la 3
- **WHEN** se imprime
- **THEN** junto a la pregunta se lee, con el número de la otra

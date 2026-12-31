## ADDED Requirements

### Requirement: Imprimir el formulario en blanco

Quien creó un formulario publicado debe (MUST) poder imprimirlo entero, en cualquiera de sus idiomas y con sitio para responder a mano. Las preguntas deben (MUST) ir numeradas. Debe (MUST) decir cuáles hay que contestar, y cuántas opciones se pueden marcar en cada una.

#### Scenario: Una encuesta para repartir en papel

- **GIVEN** un formulario publicado con preguntas de varios tipos
- **WHEN** quien lo creó pulsa «Imprimir en blanco»
- **THEN** ve todas sus preguntas con líneas para escribir y marcas para elegir, y lo puede imprimir o guardar en PDF

#### Scenario: Está traducido

- **WHEN** elige otro de los idiomas del formulario
- **THEN** la hoja sale en ese idioma, también lo que añade Kadu Forms

#### Scenario: Un borrador que no se imprime

- **GIVEN** un formulario que no se ha publicado nunca
- **WHEN** alguien abre la dirección de su hoja
- **THEN** lee que antes hay que publicarlo

#### Scenario: Se responde con la cuenta

- **GIVEN** un formulario que pide la cuenta para responder
- **WHEN** quien lo creó va a imprimirlo
- **THEN** lee que no podrá copiar las respuestas de otra persona en su nombre

### Requirement: Decir en papel lo que en la pantalla pasa solo

Cuando una página, un bloque o una pregunta dependen de una respuesta, la hoja debe (MUST) decir de cuál, con el número de su pregunta. Al final de una página debe (MUST) decir en qué pregunta se sigue, si no es en la siguiente. Los límites de una respuesta deben (MUST) estar escritos junto a la pregunta.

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

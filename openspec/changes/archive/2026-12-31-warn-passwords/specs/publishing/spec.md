# Cambios

## ADDED Requirements

### Requirement: Una pregunta que pide una contraseña

Antes de publicar se debe (MUST) decir qué preguntas parecen pedir una contraseña, una clave o un PIN, y llevar a cada una. Se debe (MUST) mirar el nombre de la pregunta y el de las filas de una tabla, no lo que se explica. No debe (MUST NOT) impedir publicar.

#### Scenario: Para ayudar con la cuenta

- **GIVEN** un borrador con la pregunta «Contraseña del campus virtual»
- **WHEN** quien lo creó abre «Publicar»
- **THEN** lee que nadie debería escribirla en un formulario, con un enlace a la pregunta
- **AND** lo puede publicar

#### Scenario: Se parece y no lo es

- **GIVEN** un borrador con la pregunta «Palabras clave» y una ayuda que dice «No escribas tu contraseña»
- **WHEN** quien lo creó abre «Publicar»
- **THEN** no lee ningún aviso

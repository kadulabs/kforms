# filling

## ADDED Requirements

### Requirement: Responder un formulario con formato

Quien responde debe (MUST) ver el formato de cada texto, con colores que se lean también en el fondo crema y en el oscuro. Un enlace a una web se debe (MUST) abrir en otra pestaña, y debe (MUST) verse que es así.
Al escuchar un texto sólo se deben (MUST) oír sus palabras.

#### Scenario: Pulsa un enlace a medias

- **GIVEN** un formulario con un enlace en su descripción, y varias preguntas ya respondidas
- **WHEN** quien responde pulsa el enlace
- **THEN** la web se abre en otra pestaña, y en la primera sigue lo que había respondido

#### Scenario: Una dirección escrita tal cual

- **GIVEN** una ayuda que dice «Está en `https://example.org/bases`.»
- **WHEN** alguien abre el formulario
- **THEN** puede pulsar la dirección, que no incluye el punto

#### Scenario: Lo que llega

- **GIVEN** una pregunta con una palabra en rojo
- **WHEN** alguien la responde
- **THEN** en la tabla de respuestas y en las descargas está su texto, sin nada más

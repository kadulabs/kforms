# editing

## ADDED Requirements

### Requirement: Poner un vídeo

Quien edita debe (MUST) poder poner y quitar el vídeo de un bloque y de una pregunta con su dirección, y leer mientras la escribe si se verá en el formulario o en otra pestaña.

#### Scenario: Uno de YouTube

- **GIVEN** la dirección de un vídeo, copiada de su página de YouTube
- **WHEN** quien edita la pega en un bloque
- **THEN** lee que se ve en el formulario, y en la página sale el vídeo con su título

#### Scenario: Uno de la web de vídeos de la universidad

- **GIVEN** la dirección de una página con un vídeo, que no es de YouTube ni de Vimeo
- **WHEN** quien edita la pega
- **THEN** lee que se abre en otra pestaña

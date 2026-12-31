# form-definition

## ADDED Requirements

### Requirement: Vídeos en la definición

Un bloque y una pregunta deben (MUST) poder tener un vídeo, con su dirección, de qué trata y, si se quiere, lo que se dice en él. Un formulario no se debe (MUST NOT) poder publicar si a un vídeo le falta de qué trata,
o si su dirección no está entera o no es segura (`https://`).

#### Scenario: Una dirección a medias

- **GIVEN** un bloque con un vídeo que tiene como dirección «video.example.org/edificio»
- **WHEN** se revisa el formulario
- **THEN** se dice que a su vídeo le falta la dirección, o que no empieza por `https://`, y lleva al sitio donde se escribe

#### Scenario: Falta de qué trata

- **GIVEN** una pregunta con un vídeo que sólo tiene su dirección
- **WHEN** se revisa el formulario
- **THEN** se dice que falta poner de qué trata

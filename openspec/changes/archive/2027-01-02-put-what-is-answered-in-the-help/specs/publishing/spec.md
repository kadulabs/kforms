# Cambios

## ADDED Requirements

### Requirement: Publicar sólo la ayuda

Se debe (MUST) poder publicar la ayuda sin nada más de lo que se está cambiando, y el servidor debe (MUST) rechazar cualquier otra cosa. Cada respuesta debe (MUST) conservar con qué ayuda se rellenó. A quien está respondiendo no se le debe (MUST NOT) pedir que acepte o repase nada otra vez.

#### Scenario: Con algo a medias

- **GIVEN** un formulario publicado, y en el editor una pregunta con otro texto sin publicar
- **WHEN** se publica una ayuda nueva de esa pregunta
- **THEN** quien responde lee la ayuda nueva y la pregunta de siempre, y el editor tiene las dos cosas

#### Scenario: El editor ya decía otra cosa

- **GIVEN** una ayuda que alguien está cambiando en el editor
- **WHEN** se publica otra para el mismo sitio
- **THEN** la del editor se queda como estaba, y se dice

#### Scenario: Dos personas a la vez

- **GIVEN** dos personas que cambian la ayuda de la misma pregunta
- **WHEN** la segunda publica la suya
- **THEN** no se publica: ve la que ha puesto la otra, y decide si pone la suya

#### Scenario: Quien había aceptado un texto

- **GIVEN** alguien que ha aceptado un texto y no ha enviado el formulario
- **WHEN** se publica un cambio de la ayuda y lo vuelve a abrir
- **THEN** lo que aceptó sigue aceptado

#### Scenario: El texto que se acepta

- **GIVEN** alguien que ha aceptado unas bases y no ha enviado el formulario
- **WHEN** alguien cambia las bases
- **THEN** no cuenta como ayuda: hace falta publicar otra versión, y se le vuelven a pedir

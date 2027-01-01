# Cambios

## ADDED Requirements

### Requirement: Publicar una solicitud

Al publicar una solicitud se debe (MUST) leer que lo es, y si quien la envía podrá ver en qué está. Si se responde sin cuenta o es anónima, debe (MUST) decir que no. No se debe (MUST NOT) poder publicar un formulario que es a la vez una solicitud y un cuestionario.

#### Scenario: Se responde sin cuenta

- **GIVEN** una solicitud que puede responder cualquiera que tenga la dirección
- **WHEN** alguien la va a publicar
- **THEN** lee que quien la envía no podrá ver en qué está

#### Scenario: Viene de un fichero

- **GIVEN** una definición en un fichero, con `quiz` y `request` a `true`
- **WHEN** alguien crea un formulario con ella y lo quiere publicar
- **THEN** no puede, y lee cuál de las dos cosas tiene que quitar

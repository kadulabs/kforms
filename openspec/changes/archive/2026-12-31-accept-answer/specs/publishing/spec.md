# Cambios

## MODIFIED Requirements

### Requirement: Publicar

Publicar debe (MUST) crear una versión con lo que se lee en la página de publicar, aunque otra persona siga cambiando el borrador. Lo que pregunta esa versión no debe (MUST NOT) cambiar nunca. Desde ese momento, quien abre la dirección ve esa versión. Después se debe (MUST) poder copiar la dirección.

#### Scenario: La primera vez

- **GIVEN** un borrador que no tiene nada que corregir
- **WHEN** quien lo creó lo publica
- **THEN** una persona sin cuenta abre su dirección y lo responde

#### Scenario: Seguir cambiándolo

- **GIVEN** un formulario publicado
- **WHEN** quien lo creó cambia una pregunta y no publica
- **THEN** quien responde ve la pregunta de antes

#### Scenario: Cambiado en otra ventana

- **GIVEN** la página de publicar abierta
- **WHEN** otra persona cambia el borrador y se pulsa «Publicar»
- **THEN** se publica lo que se leía, y la página dice que hay algo más sin publicar

#### Scenario: Publicado en otra ventana

- **GIVEN** la página de publicar abierta
- **WHEN** otra persona publica antes, y se pulsa «Publicar»
- **THEN** no se publica otra vez, y se enseña cómo está ahora

#### Scenario: Sin cambios

- **GIVEN** un borrador que dice lo mismo que lo publicado
- **WHEN** alguien abre «Publicar»
- **THEN** la página lo dice, y no hay nada que publicar

#### Scenario: Cambia cuál es la correcta

- **GIVEN** un cuestionario publicado en el que se da por buena otra respuesta
- **WHEN** se mira qué se preguntó a quien ya había respondido
- **THEN** es lo mismo que se publicó, y se conserva cuáles eran entonces las respuestas correctas

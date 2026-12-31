# Cambios

## MODIFIED Requirements

### Requirement: Publicar

Publicar debe (MUST) crear una versión con lo que se lee en la página de publicar, que no cambia nunca, aunque otra persona siga cambiando el borrador. Desde ese momento, quien abre la dirección ve esa versión. Después se debe (MUST) poder copiar la dirección.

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

### Requirement: Qué cambia

Si ya había una versión, antes de publicar otra se debe (MUST) decir qué preguntas son nuevas, cuáles cambian y cuáles se quitan, quién lo ha hecho si han sido varias personas, y qué pasa con las respuestas que ya hay. Esas respuestas no se deben (MUST NOT) modificar.

#### Scenario: Una pregunta que se quita

- **GIVEN** un formulario con tres respuestas
- **WHEN** alguien quita una pregunta y abre «Publicar»
- **THEN** ve que se quita, y que lo ya respondido se conserva

#### Scenario: Otro texto

- **WHEN** alguien cambia el texto de una pregunta y abre «Publicar»
- **THEN** ve el texto nuevo y el que tenía

#### Scenario: Entre dos personas

- **GIVEN** un formulario publicado, y dos personas que han cambiado una pregunta cada una
- **WHEN** una de ellas abre «Publicar»
- **THEN** junto a cada cambio pone quién lo ha hecho

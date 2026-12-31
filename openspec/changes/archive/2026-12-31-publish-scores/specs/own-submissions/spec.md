# Cambios

## MODIFIED Requirements

### Requirement: La nota en Mis envíos

En un cuestionario, quien vuelve a leer lo que envió debe (MUST) ver lo que se pueda saber de su nota en ese momento. En la lista debe (MUST) leer si ya está, si falta corregir una parte o si todavía no se ha publicado. Publicada, debe (MUST) leer también los comentarios, sin el nombre de quien ha corregido.

#### Scenario: Quien lo creó ha cambiado de idea

- **GIVEN** alguien que vio su nota al enviar
- **WHEN** quien creó el cuestionario elige que no se vea nada, y esa persona abre su envío
- **THEN** lee lo que respondió, sin la nota

#### Scenario: Ya está corregido

- **GIVEN** alguien que respondió un cuestionario con una pregunta que corrige una persona
- **WHEN** se publica su nota y abre **Mis envíos**
- **THEN** lee que ya está, y al abrirlo ve sus puntos y lo que le han comentado

### Requirement: Si se ve la nota no se cambia

Lo enviado en un cuestionario no se debe (MUST NOT) poder cambiar si la nota se ve al enviar, ni después de publicarla, aunque se vuelva a ocultar.

#### Scenario: Ha visto qué ha fallado

- **GIVEN** un cuestionario que permitía cambiar lo enviado, y en el que ahora se ve la nota
- **WHEN** alguien abre su envío
- **THEN** no puede cambiarlo, y en los ajustes se lee por qué

#### Scenario: Se oculta después de haberla publicado

- **GIVEN** un cuestionario que permite cambiar lo enviado hasta que se publiquen las notas
- **WHEN** se publica la nota de alguien y se vuelve a ocultar
- **THEN** esa persona ya no puede cambiar lo que envió

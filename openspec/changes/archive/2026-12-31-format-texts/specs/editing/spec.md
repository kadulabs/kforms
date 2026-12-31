# editing

## ADDED Requirements

### Requirement: Dar formato a un texto

Quien edita debe (MUST) poder dar y quitar formato a lo que tiene seleccionado, y verlo en el campo donde escribe igual que en el formulario. Debe (MUST) poder hacerlo todo sólo con el teclado. Los botones sólo se deben
(MUST) ver en el campo donde se escribe.

#### Scenario: Un color, con el teclado

- **GIVEN** una palabra seleccionada en una pregunta
- **WHEN** quien edita va a los botones, abre los colores y pasa de uno a otro con las flechas
- **THEN** la palabra cambia de color en el campo y en la página a la vez, y con **Intro** sigue escribiendo donde estaba

#### Scenario: Una dirección a medias

- **WHEN** quien edita pone un enlace a «example.org»
- **THEN** el enlace lleva a `https://example.org`

#### Scenario: Algo que no es una dirección

- **WHEN** quien edita pone un enlace a «la web de siempre»
- **THEN** lee cómo tiene que ser, y el enlace no se pone

#### Scenario: Cambiar de idea

- **GIVEN** una parte con negrita, un color y otro tamaño
- **WHEN** quien edita la selecciona y elige «Quitar el formato»
- **THEN** queda sólo el texto, con su enlace si lo tenía

### Requirement: Pegar de otro programa

Al pegar un texto en un campo con formato, debe (MUST) quedarse el formato que se puede dar ahí. El resto no se debe (MUST NOT) ver en el campo ni guardarse.

#### Scenario: De un procesador de textos

- **GIVEN** un texto con un título grande, una parte tachada, una lista y una imagen
- **WHEN** quien edita lo pega en una descripción
- **THEN** están el texto y la lista, sin el tamaño, el tachado ni la imagen

#### Scenario: Varias líneas en una pregunta

- **WHEN** quien edita pega dos párrafos en una pregunta
- **THEN** quedan en una sola línea

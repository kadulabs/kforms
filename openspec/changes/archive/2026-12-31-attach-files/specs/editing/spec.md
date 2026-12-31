# editing

## ADDED Requirements

### Requirement: Decir qué ficheros se piden

Al crear una pregunta de fichero se debe (MUST) poder decir cuántos, de qué tipo y cuánto puede ocupar cada uno, y ver al momento cómo se le explica a quien responde. No se debe (MUST NOT) ofrecer un
tamaño mayor que el de la instalación.

#### Scenario: Pide cinco imágenes

- **GIVEN** una pregunta de fichero recién creada
- **WHEN** alguien elige cinco y deja marcadas sólo las imágenes
- **THEN** en la página se lee «Hasta 5 imágenes, de 10 MB como máximo cada una.»

#### Scenario: Marca «Cualquiera»

- **GIVEN** una pregunta que admite PDF e imágenes
- **WHEN** alguien marca **Cualquiera**
- **THEN** se quitan las demás marcas

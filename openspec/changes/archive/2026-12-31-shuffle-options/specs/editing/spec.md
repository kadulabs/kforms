# editing

## ADDED Requirements

### Requirement: Añadir las opciones que van al final

Quien edita una pregunta con opciones debe (MUST) poder añadir «Otro», «Todas las anteriores» y «Ninguna de las anteriores», y cambiar su texto. Las que se añadan después deben (MUST) quedar antes
que ellas.

#### Scenario: Añade una opción más

- **GIVEN** una pregunta con «Ninguna de las anteriores»
- **WHEN** alguien añade otra opción
- **THEN** queda delante de «Ninguna de las anteriores»

#### Scenario: Elige el orden aleatorio

- **WHEN** marca que las opciones salgan en orden aleatorio
- **THEN** en el editor las sigue viendo como las ha escrito

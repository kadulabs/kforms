# Cambios

## ADDED Requirements

### Requirement: Ayuda que se abre donde hace falta

Una pregunta, un bloque o una página pueden tener más ayuda, que sale cerrada (RF-AYU-01). Quien responde debe (MUST) poder abrirla y cerrarla ahí mismo, también con el teclado, sin perder lo que ha respondido. En papel debe (MUST) salir entera.

#### Scenario: Una duda al responder

- **GIVEN** una pregunta con más ayuda, y otra respondida
- **WHEN** quien responde pulsa «Más ayuda»
- **THEN** lee el texto debajo de la pregunta, y lo respondido sigue ahí

#### Scenario: Una pregunta que no tiene más ayuda

- **WHEN** quien responde la ve
- **THEN** no hay nada que abrir

#### Scenario: Más ayuda en papel

- **WHEN** se imprime el formulario en blanco
- **THEN** la ayuda sale entera debajo de la pregunta

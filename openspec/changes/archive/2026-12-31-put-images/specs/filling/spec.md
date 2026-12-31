# filling

## ADDED Requirements

### Requirement: Responder con imágenes

Quien responde debe (MUST) ver la imagen de un bloque y la de una pregunta antes de lo que tiene que responder, y elegir una opción pulsando su imagen. Quien no las ve debe (MUST) saber lo que hay en ellas,
con un lector de pantalla o con «Escuchar», y de las que son un adorno no se debe (MUST NOT) decir nada.

#### Scenario: Elige pulsando una imagen

- **GIVEN** una pregunta con cuatro opciones, cada una con su imagen
- **WHEN** quien responde pulsa la segunda
- **THEN** queda elegida, y se ve cuál es

#### Scenario: Sin ver la pantalla

- **GIVEN** esa misma pregunta, y un lector de pantalla
- **WHEN** quien responde llega a la segunda opción
- **THEN** oye su nombre y, después, lo que se ve en su imagen

#### Scenario: En un móvil

- **WHEN** alguien abre en un móvil un formulario con imágenes
- **THEN** ninguna se sale de la página, y las de las opciones van de dos en dos

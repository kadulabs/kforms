# editing

## ADDED Requirements

### Requirement: Elegir el orden de las preguntas de un bloque

Quien edita un formulario debe (MUST) poder poner en orden aleatorio las preguntas de un bloque, y dejar algunas siempre en su sitio. En el editor las preguntas deben
(MUST) seguir en el orden en que se han escrito, y se debe (MUST) ver qué bloques cambian de orden.

#### Scenario: Un bloque en orden aleatorio

- **WHEN** alguien marca que las preguntas de un bloque salgan en orden aleatorio
- **THEN** en el centro sigue viéndolas como las ha escrito, y junto al título del bloque lee que salen en orden aleatorio

#### Scenario: Dejar una pregunta en su sitio

- **GIVEN** un bloque en orden aleatorio
- **WHEN** elige una de sus preguntas
- **THEN** la puede dejar siempre en su sitio
- **AND** en un bloque que no está en orden aleatorio no se le ofrece

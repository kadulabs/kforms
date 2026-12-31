# submissions

## ADDED Requirements

### Requirement: Saber en qué idioma se respondió

Quien ve las respuestas de un formulario en varios idiomas debe (MUST) verlas todas juntas, con las preguntas en el idioma en que se escribió, y debe (MUST) saber en cuál respondió cada persona: en la tabla, al abrir la respuesta y en las descargas.

#### Scenario: Una en inglés y otra en castellano

- **GIVEN** un formulario que una persona ha respondido en castellano y otra en inglés, con la misma opción
- **WHEN** quien lo creó abre las respuestas
- **THEN** las dos dicen lo mismo en esa columna, y en **Idioma** pone castellano e inglés

#### Scenario: Ninguna dice el idioma

- **GIVEN** un formulario en un solo idioma
- **WHEN** quien lo creó abre las respuestas
- **THEN** no hay ninguna columna de idioma

# Cambios

## ADDED Requirements

### Requirement: Descargar un documento

Los documentos de una pregunta o de un bloque deben (MUST) verse antes de responder, con lo que es cada uno, su tipo y lo que ocupa. Se descargan sin entrar con la cuenta, y nunca se abren dentro de la página.

#### Scenario: Un modelo para rellenar

- **GIVEN** una pregunta que pide una carta y da su modelo
- **WHEN** alguien pulsa «Modelo de carta de aceptación»
- **THEN** se descarga con el nombre de su fichero, y lo que había respondido sigue en la página

#### Scenario: Con una voz

- **GIVEN** una pregunta con un documento
- **WHEN** alguien pulsa «Escuchar»
- **THEN** la voz dice que se puede descargar y qué es

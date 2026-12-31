# filling

## ADDED Requirements

### Requirement: Un orden para cada persona

Si las preguntas de un bloque salen en orden aleatorio, cada persona debe (MUST) verlas en un orden elegido al azar, que no debe (MUST NOT) cambiar mientras responde.

#### Scenario: Vuelve más tarde

- **GIVEN** alguien que ha respondido una parte y ha cerrado la página
- **WHEN** vuelve a abrir el formulario en ese navegador
- **THEN** ve las preguntas en el mismo orden que antes

#### Scenario: Revisa lo que ha respondido

- **WHEN** llega a la revisión
- **THEN** las respuestas están en el orden en que ha visto las preguntas

#### Scenario: Quien recibe las respuestas

- **GIVEN** dos personas que han visto las preguntas en orden distinto
- **WHEN** quien gestiona el formulario abre las respuestas
- **THEN** las dos están en el orden del formulario

# filling

## ADDED Requirements

### Requirement: Una opción que va sola

En una pregunta de varias respuestas, marcar «Ninguna de las anteriores» o «Todas las anteriores» debe (MUST) quitar las demás, y marcar otra debe (MUST) quitar esa.

#### Scenario: Cambia de idea

- **GIVEN** alguien que ha marcado dos opciones
- **WHEN** marca «Ninguna de las anteriores»
- **THEN** es la única que queda marcada

### Requirement: Las opciones, en un orden para cada persona

Si las opciones de una pregunta salen en orden aleatorio, cada persona debe (MUST) verlas en un orden elegido al azar, que no debe (MUST NOT) cambiar mientras responde.

#### Scenario: Vuelve a la pregunta

- **WHEN** alguien vuelve a abrir el formulario a medias en ese navegador
- **THEN** ve las opciones en el mismo orden que antes

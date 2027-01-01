# Cambios

## ADDED Requirements

### Requirement: En qué está una solicitud

Quien envió una solicitud con su cuenta debe (MUST) ver en «Mis envíos» en qué está. Al abrirla debe (MUST) leer qué quiere decir, desde cuándo, los estados en que estuvo, lo que se le ha dicho y el contacto, en su idioma. No debe (MUST NOT) saber quién la ha revisado, ni que hay comentarios que no lee.

#### Scenario: Le han dicho que no

- **GIVEN** una solicitud denegada
- **WHEN** quien la envió la abre
- **THEN** lee que está denegada y por qué, y a quién puede preguntar

#### Scenario: Un comentario interno

- **GIVEN** una solicitud aceptada con un comentario que es sólo para quien ve las respuestas
- **WHEN** quien la envió la abre
- **THEN** lee que está aceptada, y nada del comentario

### Requirement: Lo que se está revisando no cambia

Si se puede cambiar lo enviado, en una solicitud se debe (MUST) poder sólo mientras nadie la haya empezado a revisar. Después debe (MUST) decir que ya no se puede.

#### Scenario: La empiezan a revisar mientras la cambia

- **GIVEN** alguien que está cambiando una solicitud recibida
- **WHEN** la ponen en revisión, y después pulsa «Enviar»
- **THEN** no cambia nada, y lee que ya no se puede cambiar

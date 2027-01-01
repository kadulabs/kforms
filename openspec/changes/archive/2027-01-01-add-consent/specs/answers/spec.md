# Cambios

## ADDED Requirements

### Requirement: Aceptar un texto

Una pregunta para aceptar un texto sólo debe (MUST) tener una respuesta: aceptado. Sin marcar la casilla no se debe (MUST NOT) guardar nada. Si es obligatoria, sin aceptarlo no se debe (MUST NOT) admitir el envío.

#### Scenario: Enviar sin aceptar las bases

- **GIVEN** una pregunta obligatoria para aceptar unas bases
- **WHEN** alguien envía sin marcarla
- **THEN** el mensaje es «Para enviar el formulario, marca esta casilla.»

#### Scenario: Lo que es optativo

- **GIVEN** una que no es obligatoria, «Podéis publicar fotos en las que salgo»
- **WHEN** alguien envía sin marcarla
- **THEN** el envío se admite, y esa pregunta queda sin responder

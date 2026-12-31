# filling

## ADDED Requirements

### Requirement: Responder con un vídeo

Quien responde debe (MUST) leer en qué web está un vídeo antes de verlo. A esa web no se le debe (MUST NOT) pedir nada hasta que lo pulsa, ni se le debe (MUST NOT) decir qué formulario es. Lo que se dice en el vídeo
debe (MUST) poder leerse sin verlo, si quien edita lo ha escrito.

#### Scenario: No lo pulsa

- **GIVEN** un formulario con un vídeo de otra web
- **WHEN** alguien lo abre, responde y lo envía sin pulsar el vídeo
- **THEN** la otra web no ha recibido nada

#### Scenario: Lo pulsa

- **WHEN** quien responde pulsa un vídeo de YouTube
- **THEN** se reproduce en el formulario, y lo que ya había escrito sigue ahí

#### Scenario: No se puede ver

- **GIVEN** un vídeo que es un fichero, y que ya no está en su sitio
- **WHEN** quien responde lo pulsa
- **THEN** lee que aquí no se puede ver, y tiene un enlace para abrirlo

#### Scenario: No puede oírlo

- **GIVEN** un vídeo con lo que se dice en él
- **WHEN** quien responde pulsa «Leer lo que se dice»
- **THEN** lo lee debajo, sin haberse conectado con la otra web

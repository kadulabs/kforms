# own-submissions

## ADDED Requirements

### Requirement: Cambiar lo que se ha enviado

Si el formulario lo permite, quien envió una respuesta con su cuenta debe (MUST) poder cambiarla mientras el formulario reciba respuestas, a partir de lo que
había respondido y con el mismo número.

#### Scenario: Una errata

- **GIVEN** un formulario abierto que permite cambiar lo enviado
- **WHEN** quien respondió ayer abre su envío, pulsa **Cambiar**, corrige una pregunta y envía
- **THEN** su envío tiene lo corregido y todo lo demás, con el número de ayer y la fecha del cambio

#### Scenario: Se deja a medias

- **WHEN** alguien empieza a cambiar su envío y cierra la página
- **THEN** sigue valiendo lo que había enviado
- **AND** al volver a cambiarlo en ese navegador, sigue donde estaba

#### Scenario: El formulario tiene otra versión

- **GIVEN** un formulario que ha cambiado desde que alguien respondió
- **WHEN** esa persona cambia su envío
- **THEN** ve las preguntas de ahora, con lo que ya había respondido en las que siguen, y lee que el formulario ha cambiado

#### Scenario: Se repite el envío

- **WHEN** llega dos veces el mismo cambio, porque falló la conexión
- **THEN** se guarda una vez, y se avisa una vez

### Requirement: Cuándo se puede cambiar un envío

Un envío no se debe (MUST NOT) poder cambiar si el formulario no lo permite, si no recibe respuestas o si la persona ya no puede responderlo. En **Mis envíos** se
debe (MUST) leer si se puede y, si hay una fecha, hasta cuándo.

#### Scenario: Con fecha de cierre

- **GIVEN** un formulario que se cierra el 29 de enero a las 14:00 y permite cambiar lo enviado
- **WHEN** quien respondió abre **Mis envíos**
- **THEN** lee que se puede cambiar hasta esa fecha

#### Scenario: Se cierra mientras se cambia

- **WHEN** alguien envía un cambio después del cierre
- **THEN** no se guarda, vale lo que había enviado antes, y se le dice

# publishing

## ADDED Requirements

### Requirement: Abrir y cerrar en una fecha

Quien creó un formulario debe (MUST) poder decir en qué fecha y a qué hora empieza a recibir respuestas, y cuándo deja de recibirlas. Debe (MUST) pasar a esa hora sin
que nadie haga nada. Lo que no tenga fecha se debe (MUST) poder hacer en cualquier momento, y abrirlo o cerrarlo a mano debe (MUST) valer también si hay una fecha.

#### Scenario: Llega la hora de cerrar

- **GIVEN** un formulario que recibe respuestas hasta las 14:00
- **WHEN** son las 14:00
- **THEN** ya no admite ninguna respuesta, y en **Mis formularios** está cerrado

#### Scenario: Se publica antes de la fecha

- **GIVEN** un formulario que se abre el lunes
- **WHEN** quien lo creó lo publica el viernes
- **THEN** está programado: no está en la página de inicio, y nadie puede responderlo hasta el lunes

#### Scenario: Abrirlo antes de tiempo

- **GIVEN** un formulario programado
- **WHEN** quien lo creó pulsa «Empezar a recibir respuestas»
- **THEN** se puede responder desde ese momento, y su fecha de apertura desaparece

#### Scenario: Volver a abrirlo después del plazo

- **GIVEN** un formulario que se cerró en su fecha
- **WHEN** quien lo creó pulsa «Volver a recibir respuestas»
- **THEN** se puede responder, y la fecha que ya había pasado desaparece

#### Scenario: Unas fechas al revés

- **WHEN** quien lo creó escribe una fecha de cierre anterior a la de apertura
- **THEN** no se guarda, y se le dice por qué

### Requirement: Un mensaje para cuando está cerrado

Quien creó un formulario debe (MUST) poder escribir lo que lee quien llega cuando está cerrado.

#### Scenario: Con mensaje

- **GIVEN** un formulario cerrado, con el mensaje «La próxima convocatoria será en septiembre»
- **WHEN** alguien abre su dirección
- **THEN** lee que ya no recibe respuestas, y ese mensaje

# Cambios

## ADDED Requirements

### Requirement: Suspender un formulario

Quien administra debe (MUST) poder suspender un formulario del que han avisado. Mientras lo está no debe (MUST NOT) recibir respuestas, salir en la página de inicio, enviar invitaciones ni enseñar sus resultados publicados. Quien lo abre debe (MUST) leer sólo su título, que se está revisando y a qué correo escribir.

#### Scenario: Alguien lo estaba rellenando

- **GIVEN** una persona que ha rellenado medio formulario
- **WHEN** lo suspenden y pulsa «Enviar»
- **THEN** lee que se está revisando, y lo que ha escrito sigue ahí cuando lo vuelven a abrir

#### Scenario: Con un tiempo máximo

- **GIVEN** alguien que responde un formulario de treinta minutos
- **WHEN** lo suspenden, se le acaba el tiempo y un día después lo vuelven a abrir
- **THEN** se envía lo que había respondido

#### Scenario: Dos personas administran

- **GIVEN** dos personas que miran las denuncias del mismo formulario
- **WHEN** una lo suspende y la otra pulsa «No tiene nada malo»
- **THEN** no se decide nada más, y la segunda ve que ya está suspendido

### Requirement: Ocultar las respuestas

Al suspender un formulario se debe (MUST) poder ocultar sus respuestas a todas las personas que las veían, también al descargarlas. Debe (MUST) proponerse si alguien ha avisado de que pide contraseñas. Quien administra no debe (MUST NOT) verlas en ningún caso.

#### Scenario: Ha recogido contraseñas

- **GIVEN** un formulario que ha pedido la contraseña a cuarenta personas
- **WHEN** lo suspenden con las respuestas ocultas
- **THEN** quien lo creó y con quien lo compartía no las pueden leer ni descargar

### Requirement: Lo que puede hacer quien lo creó

Quien creó un formulario suspendido debe (MUST) saberlo por correo y en todas las páginas del formulario, con lo que le piden. Debe (MUST) poder cambiarlo y publicarlo, pero no debe (MUST NOT) poder abrirlo, eliminarlo, eliminar sus respuestas ni pasárselo a nadie.

#### Scenario: Quita la pregunta

- **GIVEN** un formulario suspendido, con el mensaje «Quita la pregunta del teléfono»
- **WHEN** quien lo creó la quita y publica
- **THEN** la versión nueva queda publicada, y el formulario sigue suspendido

### Requirement: Volver a abrir

Quien administra debe (MUST) poder volver a abrir un formulario suspendido o cerrado. Debe (MUST) quedar como lo tenía quien lo creó, que vuelve a ver las respuestas y recibe un correo.

#### Scenario: Ya estaba cerrado

- **GIVEN** un formulario que quien lo creó había cerrado antes de que lo suspendieran
- **WHEN** quien administra lo vuelve a abrir
- **THEN** sigue cerrado, y quien lo creó lo puede abrir cuando quiera

### Requirement: Dejar cerrado

Quien administra debe (MUST) poder dejar cerrado un formulario suspendido, y para eso debe (MUST) escribir por qué. Quien lo creó debe (MUST) leer el motivo, y no debe (MUST NOT) poder abrirlo. Si no veía las respuestas, tampoco debe (MUST NOT) poder eliminarlas.

#### Scenario: Sin decir por qué

- **WHEN** quien administra pulsa «Dejarlo cerrado» sin escribir nada
- **THEN** no se cierra, y se le pide el motivo

### Requirement: Lo que se ha hecho

De cada formulario del que han avisado debe (MUST) quedar qué se ha hecho, quién y cuándo, con lo que se dijo a quien lo creó. Sólo lo debe (MUST) ver quien administra.

#### Scenario: Semanas después

- **GIVEN** un formulario que se suspendió y se dejó cerrado hace un mes
- **WHEN** otra persona que administra lo abre en «Cerrados»
- **THEN** ve quién lo hizo, cuándo y por qué

# reports Specification

## Purpose

Que cualquiera pueda avisar de un formulario que parece un engaño, y que quien administra los formularios lo revise sin ver las respuestas de nadie.

## Requirements

### Requirement: Avisar de un formulario

Cualquiera debe (MUST) poder avisar, sin cuenta, de un formulario publicado que le parece un engaño, desde el pie de todas sus páginas. Debe (MUST) marcar al menos un motivo, y puede contar más y dejar su correo. Esa página no debe (MUST NOT) enseñar el aspecto ni el contacto del formulario, que pueden ser parte del engaño.

#### Scenario: Pide una contraseña

- **GIVEN** un formulario que pide la contraseña de la cuenta
- **WHEN** quien lo recibe pulsa «¿Parece un engaño?», marca que pide contraseñas y avisa
- **THEN** lee que se va a revisar, y a qué correo escribir si ya la había puesto

#### Scenario: Se arrepiente

- **GIVEN** una persona que ha rellenado medio formulario
- **WHEN** va a avisar y pulsa «Cancelar»
- **THEN** el formulario sigue con lo que había escrito

#### Scenario: Dentro de otra web

- **GIVEN** un formulario puesto dentro de la página de un departamento
- **WHEN** alguien pulsa «¿Parece un engaño?»
- **THEN** la página para avisar se abre en otra pestaña

#### Scenario: Otra cosa, sin decir cuál

- **WHEN** alguien marca sólo «Otra cosa» y avisa sin escribir nada
- **THEN** no se envía, y se le pide que cuente qué es

### Requirement: Un aviso por persona y día

De un mismo formulario debe (MUST) contar un aviso por navegador y día, y el último debe (MUST) sustituir al anterior. Desde una misma red debe (MUST) haber un máximo cada diez minutos.

#### Scenario: Avisa dos veces

- **GIVEN** alguien que ha avisado de un formulario por la mañana
- **WHEN** vuelve a avisar por la tarde, con otro motivo
- **THEN** quien administra ve una sola denuncia, con lo último

### Requirement: Decírselo a quien administra

Con el primer aviso de un formulario se debe (MUST) escribir a cada persona que administra, y mientras no se decida, una vez al día como mucho si llegan más. El correo no debe (MUST NOT) llevar lo que ha escrito quien avisa, ni quién es.

#### Scenario: Muchos avisos en una mañana

- **GIVEN** un formulario del que avisan cuarenta personas en una hora
- **THEN** cada persona que administra recibe un correo, y no cuarenta

### Requirement: Revisar una denuncia

Sólo quien administra debe (MUST) ver las denuncias. De cada formulario debe (MUST) ver qué dicen, qué pregunta y de quién es. De sus respuestas sólo debe (MUST) saber cuántas hay.

#### Scenario: Varios formularios

- **GIVEN** un formulario con doce denuncias y otro con una
- **WHEN** quien administra abre «Denuncias»
- **THEN** ve primero el de doce, con el motivo que más se repite

#### Scenario: Quien no administra

- **WHEN** alguien que crea formularios abre la dirección de las denuncias
- **THEN** lee que no puede ver esa página

### Requirement: No tiene nada malo

Quien administra debe (MUST) poder decir que un formulario no tiene nada malo, y deshacerlo. El formulario debe (MUST) seguir igual, y a quien lo creó no se le debe (MUST NOT) decir nada. Si alguien vuelve a avisar, debe (MUST) volver a estar por revisar.

#### Scenario: Una falsa alarma

- **GIVEN** un formulario del que ha avisado una persona
- **WHEN** quien administra lo mira y pulsa «No tiene nada malo»
- **THEN** pasa a «Sin problemas», y sigue recibiendo respuestas

#### Scenario: Llega otra mientras lo mira

- **GIVEN** quien administra está leyendo las tres denuncias de un formulario
- **WHEN** llega la cuarta y pulsa «No tiene nada malo»
- **THEN** no se decide nada, y ve la que acaba de llegar

### Requirement: Quien avisa no se conoce

A quien creó el formulario no se le debe (MUST NOT) decir quién ha avisado, ni cuántas personas. El correo que deja quien avisa se debe (MUST) borrar al año de decidir.

#### Scenario: Pasa un año

- **GIVEN** una denuncia con un correo, revisada hace más de un año
- **THEN** la denuncia sigue ahí, sin el correo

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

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

# Cambios

## ADDED Requirements

### Requirement: Rellenar lo que es de la unidad

Quien ve una respuesta debe (MUST) poder rellenar en ella las preguntas de la unidad, las de la última versión publicada, aunque deje alguna sin responder. Nada se debe (MUST NOT) guardar hasta que lo diga, y se le debe (MUST) avisar si se va sin guardarlo. Lo que se calcula con lo respondido se debe (MUST) volver a calcular si cambia.

#### Scenario: Una respuesta de antes

- **GIVEN** una respuesta que llegó antes de que hubiera preguntas para la unidad
- **WHEN** se publican y alguien la abre
- **THEN** las puede rellenar, y están vacías

#### Scenario: Se va sin guardar

- **GIVEN** alguien que ha escrito un número de expediente y no lo ha guardado
- **WHEN** pulsa un enlace a otra página
- **THEN** se le pregunta si lo guarda, y puede quedarse

#### Scenario: Al aceptar una solicitud

- **GIVEN** una solicitud con algo escrito en ese apartado y sin guardar
- **WHEN** quien la revisa pulsa «Aceptar»
- **THEN** se guarda antes de aceptarla

### Requirement: Dos personas rellenan lo mismo

Si alguien guarda algo de la unidad mientras otra persona lo está rellenando, ninguna debe (MUST NOT) perder lo suyo sin saberlo. Se debe (MUST) guardar quién cambió cada respuesta, cuándo y qué ponía antes.

#### Scenario: La misma pregunta

- **GIVEN** dos personas con la misma solicitud abierta, y una guarda un importe
- **WHEN** la otra guarda otro distinto
- **THEN** no se guarda todavía: lee el que ha puesto la primera y elige con cuál se queda

#### Scenario: Preguntas distintas

- **GIVEN** dos personas que rellenan cada una una pregunta
- **WHEN** guardan las dos
- **THEN** están las dos respuestas

### Requirement: Leer lo de la unidad en la tabla

Las respuestas de la unidad deben (MUST) estar en la tabla y en las descargas, después de las demás. Se debe (MUST) poder buscar en ellas y ordenar por ellas, y saber que no son de quien respondió.

#### Scenario: Buscar un expediente

- **GIVEN** varias solicitudes con su número de expediente
- **WHEN** alguien escribe uno en el buscador
- **THEN** sale esa solicitud

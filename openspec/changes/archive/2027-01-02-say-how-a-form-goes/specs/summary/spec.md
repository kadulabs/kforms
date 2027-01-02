# Cambios

## ADDED Requirements

### Requirement: Cuándo han llegado las respuestas

El resumen debe (MUST) decir cuántas respuestas llegaron cada día, semana, mes o año, con los días de la zona horaria de la universidad. Si llegaron todas el mismo día, no debe (MUST NOT) tener ese gráfico.

#### Scenario: Después de un recordatorio

- **GIVEN** una encuesta con diez respuestas el lunes, una el martes y quince el miércoles
- **WHEN** alguien abre su resumen
- **THEN** ve una columna por día, con cuántas llegaron en cada uno

#### Scenario: Cerca de medianoche

- **GIVEN** una universidad de Madrid y una respuesta enviada allí a las 00:10 del martes
- **WHEN** alguien abre el resumen
- **THEN** cuenta en el martes

### Requirement: Cómo van las solicitudes

El resumen de una solicitud debe (MUST) decir cuántas hay en cada estado, cuántas faltan por revisar y cuántos días laborables lleva esperando la que más. También debe (MUST) decir cuántas llegan y cuántas se resuelven en los mismos días. Quien ve sólo algunas respuestas debe (MUST) tener sólo las suyas.

#### Scenario: Falta trabajo por hacer

- **GIVEN** una solicitud con dos envíos sin revisar, el primero llegado hace cuatro días laborables
- **WHEN** quien los revisa abre el resumen
- **THEN** lee que faltan dos y cuánto lleva esperando el primero, con un enlace para revisarlos

#### Scenario: Llega más de lo que se resuelve

- **GIVEN** una semana en la que llegan veinte y se resuelven cinco
- **WHEN** alguien abre el resumen
- **THEN** ve las dos columnas de esa semana a la misma escala

#### Scenario: Una persona que ve sólo las de su facultad

- **WHEN** abre el resumen
- **THEN** ninguna cantidad incluye las de otra

### Requirement: Cuánto se tarda en resolver una solicitud

El resumen de una solicitud debe (MUST) decir la media, la mediana, los extremos y el reparto de los días laborables que pasan desde que llega cada una hasta que se acepta o se deniega. Los días laborables deben (MUST) ser de lunes a viernes, y se debe (MUST) decir que no se descuentan los festivos.

#### Scenario: Un fin de semana en medio

- **GIVEN** una solicitud que llega un viernes y se acepta el lunes siguiente
- **WHEN** alguien abre el resumen
- **THEN** cuenta como un día

#### Scenario: Una que se volvió a abrir

- **GIVEN** una solicitud denegada el miércoles, abierta otra vez el jueves y aceptada el martes siguiente
- **WHEN** alguien abre el resumen
- **THEN** cuenta hasta el martes

#### Scenario: Ninguna está resuelta

- **WHEN** alguien abre el resumen
- **THEN** lo dice, en vez de enseñar un gráfico vacío

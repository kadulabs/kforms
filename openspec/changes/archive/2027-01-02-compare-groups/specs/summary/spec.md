# Cambios

## ADDED Requirements

### Requirement: Comparar lo que dice cada grupo

El resumen se debe (MUST) poder comparar según una pregunta de una opción, de varias, de sí y no o de valoración. Cada gráfico debe (MUST) tener entonces una fila por cada respuesta que tenga esa pregunta, con cuántas personas hay en ella. Quien no la haya respondido debe (MUST) estar en una fila aparte. Lo que no se puede comparar debe (MUST) salir como siempre.

#### Scenario: Qué facultad está menos contenta

- **GIVEN** una encuesta con una pregunta de facultad y una valoración
- **WHEN** alguien elige «Facultad» en «Comparar según»
- **THEN** la valoración tiene una fila por facultad, con su reparto, su media y cuántas personas la han respondido

#### Scenario: Cuánto gasta cada departamento

- **GIVEN** un formulario que pide el importe de una factura y el departamento
- **WHEN** alguien compara según el departamento
- **THEN** lee el importe medio y el total de cada uno

#### Scenario: Alguien que está en dos grupos

- **GIVEN** una pregunta en la que se pueden marcar varios días
- **WHEN** alguien compara según ella
- **THEN** quien ha marcado dos días cuenta en la fila de los dos

#### Scenario: Una opción que nadie ha elegido

- **WHEN** alguien compara según una pregunta con una opción sin respuestas
- **THEN** esa opción no tiene fila

### Requirement: Comparar las notas y las solicitudes

Al comparar, el resumen de un cuestionario debe (MUST) decir la nota media de cada grupo, sólo con las notas a las que no les falta nada. El de una solicitud debe (MUST) decir en qué estado están las de cada grupo y cuántos días laborables se tarda de media en resolverlas.

#### Scenario: Una facultad en la que se tarda más

- **GIVEN** una solicitud con una pregunta de facultad
- **WHEN** quien la lleva compara según la facultad
- **THEN** ve cuántas hay aceptadas y denegadas en cada una, y los días que se tarda de media

### Requirement: Comparar sólo algunas

Se debe (MUST) poder comparar y filtrar a la vez, y lo elegido debe (MUST) estar en la dirección de la página. Mientras se compara, el resumen no debe (MUST NOT) ofrecer presentarlo ni publicarlo, y al imprimirlo debe (MUST) decir según qué se compara.

#### Scenario: Sólo las de este mes

- **GIVEN** un resumen comparado según la facultad
- **WHEN** alguien elige los últimos 30 días
- **THEN** cada grupo tiene sólo las respuestas de esos días, y se sigue comparando

#### Scenario: Quitar los filtros

- **GIVEN** un resumen filtrado y comparado
- **WHEN** alguien pulsa «Quitar filtros»
- **THEN** se cuentan todas, y se sigue comparando

### Requirement: Muchas opciones o muchos grupos

Un gráfico comparado no debe (MUST NOT) distinguir más de ocho opciones ni más de treinta grupos. Las opciones menos elegidas y los grupos con menos personas deben (MUST) ir juntos, y si no se pueden juntar porque se podían marcar varias, se debe (MUST) decir que sólo están las más elegidas.

#### Scenario: Una pregunta con doce motivos

- **GIVEN** una pregunta de una opción con doce motivos
- **WHEN** alguien la mira comparada según otra
- **THEN** ve los siete más elegidos y, en otra parte, los demás juntos

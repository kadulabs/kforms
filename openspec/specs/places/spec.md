# places Specification

## Purpose

Que una opción sólo la puedan elegir tantas personas como caben, y que quien responde sepa cuántas plazas quedan.

## Requirements

### Requirement: Decir cuántas plazas hay

Quien edita debe (MUST) poder decir cuántas personas pueden elegir cada opción de una pregunta de una opción o de varias, la misma cantidad en todas o una distinta en cada una. La que se deja en blanco no tiene límite.

#### Scenario: Los turnos de un taller

- **GIVEN** una pregunta con tres turnos
- **WHEN** quien la edita marca «Limitar las plazas» y escribe 15
- **THEN** cada turno tiene 15 plazas

#### Scenario: Una lista de espera

- **GIVEN** tres turnos con 15 plazas
- **WHEN** quien los edita añade «Avisadme si hay otro» y deja sus plazas en blanco
- **THEN** esa opción se puede elegir siempre

### Requirement: Ver cuántas quedan

Quien responde debe (MUST) leer junto a cada opción con límite cuántas plazas quedan. La que no tiene ninguna debe (MUST) decir que está completa y no poderse elegir.

#### Scenario: Queda una

- **GIVEN** un turno de 15 plazas que han elegido 14 personas
- **WHEN** alguien abre el formulario
- **THEN** lee «Queda 1 plaza» y lo puede elegir

#### Scenario: Un turno completo

- **GIVEN** un turno de 15 plazas que han elegido 15 personas
- **WHEN** alguien abre el formulario
- **THEN** lee «Completo» y no lo puede elegir

### Requirement: La última plaza es para una persona

Al enviar, el servidor debe (MUST) comprobar que queda sitio en lo elegido, también si llegan varios envíos a la vez. Al que no le queda no se le acepta, y quien lo envía debe (MUST) poder elegir otra cosa sin perder lo que ha escrito.

#### Scenario: Dos a la vez

- **GIVEN** un turno en el que queda una plaza
- **WHEN** dos personas lo eligen y envían a la vez
- **THEN** sólo se acepta un envío

#### Scenario: Se llena mientras alguien responde

- **GIVEN** alguien que ha elegido la última plaza y todavía no ha enviado
- **WHEN** otra persona la ocupa y la primera envía
- **THEN** la primera lee que lo que había elegido ya no está disponible, ve el turno completo, y lo demás que ha escrito sigue ahí

#### Scenario: Se envía dos veces lo mismo

- **GIVEN** alguien que ha ocupado la última plaza y no sabe si ha llegado
- **WHEN** su navegador lo envía otra vez
- **THEN** recibe el mismo número, y cuenta como una plaza

### Requirement: Cuándo queda una plaza libre

La plaza de una opción debe (MUST) quedar libre si el envío se elimina, si quien lo envió elige otra, o si es una solicitud que se retira o se deniega. Quien cambia lo que envió debe (MUST) conservar la suya.

#### Scenario: Una solicitud denegada

- **GIVEN** un turno completo con una solicitud pendiente
- **WHEN** quien la revisa la deniega
- **THEN** en ese turno queda una plaza

#### Scenario: Cambiar otra cosa

- **GIVEN** alguien que tiene una plaza en un turno completo
- **WHEN** cambia su teléfono
- **THEN** sigue en el mismo turno

### Requirement: Añadir y quitar plazas

Debe (MUST) valer el número de la última versión publicada, también para quien tenía abierta la de antes. Si hay menos plazas que personas, ninguna debe (MUST) perder la que tiene.

#### Scenario: Se añaden plazas

- **GIVEN** un turno completo de 15
- **WHEN** quien lo edita lo cambia a 20 y publica
- **THEN** quedan 5

#### Scenario: Se quitan

- **GIVEN** un turno de 15 con 12 personas
- **WHEN** quien lo edita lo cambia a 10 y publica
- **THEN** está completo, y las 12 siguen apuntadas

### Requirement: Un formulario sin plazas

Si en una pregunta que todo el mundo tiene que responder no queda nada que elegir, el formulario debe (MUST) decir que ya no quedan plazas, sin enseñar las preguntas.

#### Scenario: Todos los turnos completos

- **GIVEN** una inscripción cuya única pregunta obligatoria es el turno, con todos completos
- **WHEN** alguien abre el formulario
- **THEN** lee que ya no quedan plazas, y que podrá responder si queda alguna libre

#### Scenario: Quien ya está apuntado

- **GIVEN** la misma inscripción, con una respuesta por persona
- **WHEN** la abre alguien que ya tiene plaza
- **THEN** lee que ya ha respondido, y puede ver lo que envió

### Requirement: La unidad puede pasarse

Lo que pone o corrige quien gestiona las respuestas no debe (MUST NOT) tener límite de plazas.

#### Scenario: Alguien llama por teléfono

- **GIVEN** un turno completo y una solicitud en otro
- **WHEN** quien la revisa la cambia al turno completo
- **THEN** se guarda, y el turno sigue completo

### Requirement: Con tiempo máximo

Con un tiempo máximo, la plaza se debe (MUST) ocupar al enviar. Si el tiempo se acaba y lo elegido ya está completo, debe (MUST) enviarse lo demás.

#### Scenario: Se acaba el tiempo

- **GIVEN** alguien que ha elegido un turno que después se ha llenado
- **WHEN** se acaba su tiempo
- **THEN** se envía lo que ha respondido, sin el turno

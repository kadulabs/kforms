# requests Specification

## Purpose

Que quien recibe lo que se pide con un formulario lo acepte o no, y quede apuntado quién lo hizo y por qué.

## Requirements

### Requirement: Un formulario que es una solicitud

Quien edita un formulario debe (MUST) poder decir que es una solicitud. Cada envío debe (MUST) estar entonces en un solo estado: recibida, en revisión, aceptada o denegada. Los que ya habían llegado deben (MUST) estar recibidos. Un cuestionario no puede ser una solicitud.

#### Scenario: Pedir una sala

- **GIVEN** un formulario publicado que es una solicitud
- **WHEN** alguien lo envía
- **THEN** su envío está recibido, y es de los que faltan por revisar

#### Scenario: Ya es un cuestionario

- **GIVEN** un cuestionario en el editor
- **WHEN** alguien quiere convertirlo en solicitud
- **THEN** no puede, y lee que no puede ser las dos cosas

#### Scenario: Deja de ser una solicitud

- **GIVEN** una solicitud con envíos aceptados
- **WHEN** se publica sin ser una solicitud
- **THEN** los estados no se ven en ningún sitio, y vuelven si lo es otra vez

### Requirement: Aceptar o denegar una solicitud

Cualquiera que vea las respuestas debe (MUST) poder poner una en revisión, aceptarla o denegarla, desde la página en que la lee. Para denegarla debe (MUST) escribir por qué. Al aceptarla puede añadir un comentario, y decidir si lo lee quien la envió. Una resuelta se debe (MUST) poder volver a revisar.

#### Scenario: No se puede aceptar

- **GIVEN** una solicitud recibida
- **WHEN** alguien pulsa «Denegar» y no escribe nada
- **THEN** no se hace nada, y lee que tiene que decir por qué

#### Scenario: Se ha equivocado

- **GIVEN** una solicitud denegada
- **WHEN** alguien la vuelve a revisar y la acepta
- **THEN** está aceptada, y se sigue leyendo que estuvo denegada y por qué

### Requirement: Saber qué se ha hecho con una solicitud

De cada cambio de estado se debe (MUST) guardar quién lo hizo, cuándo y qué escribió. Quien ve las respuestas debe (MUST) leerlo al abrir la solicitud, y saber qué comentarios no lee quien la envió.

#### Scenario: La revisan dos personas

- **GIVEN** una solicitud que una persona puso en revisión y otra ha aceptado
- **WHEN** alguien la abre
- **THEN** lee los dos cambios, con el nombre de cada una y la fecha

### Requirement: Dos personas con la misma solicitud

Si una solicitud ya no está como la veía quien la resuelve, no se debe (MUST NOT) hacer nada, y se le debe (MUST) decir en qué está ahora, sin perder lo que había escrito.

#### Scenario: Otra persona ha ido más rápido

- **GIVEN** dos personas que miran la misma solicitud, y una la acepta
- **WHEN** la otra la deniega
- **THEN** sigue aceptada, y la segunda lee que ha cambiado y conserva su motivo

#### Scenario: La ha cambiado quien la envió

- **GIVEN** alguien que lee una solicitud recibida
- **WHEN** quien la envió la cambia, y después se acepta lo que se estaba leyendo
- **THEN** no se acepta, y se ve lo que pone ahora

### Requirement: Ver las que faltan por revisar

En la tabla de una solicitud se debe (MUST) leer en qué está cada envío y cuántos hay en cada estado. Se debe (MUST) poder ver sólo los de uno, ordenarlos por su estado y, desde uno, pasar al siguiente por revisar.

#### Scenario: De una en una

- **GIVEN** tres solicitudes recibidas
- **WHEN** alguien resuelve la primera y pulsa «Siguiente por revisar»
- **THEN** se abre otra de las que faltan, sin volver a la tabla

#### Scenario: No queda ninguna de ese estado

- **GIVEN** una tabla en la que se ven sólo las recibidas
- **WHEN** ya no hay ninguna
- **THEN** lo dice, y se pueden ver todas

### Requirement: Avisar de que hay novedades

Al aceptar, denegar o volver a revisar una solicitud se debe (MUST) poder avisar por correo a quien la envió: al de su cuenta, si está comprobado, o al que escribió. El correo no debe (MUST NOT) decir qué se ha decidido, ni por qué, ni quién lo ha hecho. Si se contesta, debe (MUST) llegar al contacto del formulario.

#### Scenario: Se deniega una reserva

- **GIVEN** una solicitud de alguien que escribió su correo
- **WHEN** quien la revisa la deniega y deja marcado «Avisar por correo»
- **THEN** le llega un correo que dice que hay novedades, con un enlace para leerlas, y queda apuntado que se avisó

#### Scenario: Se ha resuelto hablando

- **GIVEN** una solicitud que se acepta con la persona delante
- **WHEN** quien la revisa desmarca «Avisar por correo»
- **THEN** no le llega ninguno

#### Scenario: Cambia antes de que salga el correo

- **GIVEN** una solicitud que se acaba de denegar por error
- **WHEN** se vuelve a revisar y se acepta antes de que salga el primer correo
- **THEN** le llega uno solo

#### Scenario: No hay a dónde escribir

- **GIVEN** una solicitud enviada sin cuenta y sin escribir ningún correo
- **WHEN** quien la revisa la acepta
- **THEN** no se le ofrece avisar, y lee que quien la envió lo verá con su enlace

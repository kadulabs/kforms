# publishing Specification

## Purpose

Cómo pasa un formulario de borrador a recibir respuestas: probarlo, saber qué le falta, publicarlo, volver a publicarlo cuando cambia, y dejar de recibir
respuestas.

## Requirements

### Requirement: Probarlo antes

Quien creó un formulario debe (MUST) poder verlo y rellenarlo como lo hará quien responda, en el ancho de un ordenador y en el de un móvil. Lo que se escribe
ahí no se debe (MUST NOT) enviar ni guardar.

#### Scenario: Hasta el final

- **GIVEN** un borrador con dos páginas
- **WHEN** quien lo creó lo rellena en la vista previa y pulsa «Enviar»
- **THEN** ve la página con el número, que es de ejemplo
- **AND** no hay ninguna respuesta nueva

#### Scenario: Como en un móvil

- **WHEN** alguien elige «Móvil» en la vista previa
- **THEN** el formulario se ve en una columna, como en un móvil

#### Scenario: Lo último que se ha escrito

- **WHEN** alguien cambia una pregunta en el editor y abre la vista previa
- **THEN** ve el cambio

### Requirement: Saber qué falta

Antes de publicar se debe (MUST) decir todo lo que impide responder el formulario, con palabras de quien no programa y con la parte en la que está. Cada cosa
debe (MUST) llevar a su sitio en el editor. Con alguna pendiente no se debe (MUST NOT) publicar, tampoco enviando la petición a mano.

#### Scenario: Ir a un problema

- **GIVEN** un borrador con una pregunta de número con mínimo 10 y máximo 5
- **WHEN** alguien abre «Publicar» y pulsa «El mínimo es mayor que el máximo»
- **THEN** llega al editor, con esa pregunta elegida y el foco en su mínimo

#### Scenario: Con algo pendiente

- **GIVEN** un borrador sin preguntas
- **WHEN** el servidor recibe la petición de publicarlo
- **THEN** no lo publica

### Requirement: Publicar

Publicar debe (MUST) crear una versión con lo que dice el borrador, que no cambia nunca. Desde ese momento, quien abre la dirección ve esa versión. Después se
debe (MUST) poder copiar la dirección.

#### Scenario: La primera vez

- **GIVEN** un borrador que no tiene nada que corregir
- **WHEN** quien lo creó lo publica
- **THEN** una persona sin cuenta abre su dirección y lo responde

#### Scenario: Seguir cambiándolo

- **GIVEN** un formulario publicado
- **WHEN** quien lo creó cambia una pregunta y no publica
- **THEN** quien responde ve la pregunta de antes

#### Scenario: Cambiado en otra ventana

- **GIVEN** la página de publicar abierta
- **WHEN** el borrador cambia en otra ventana y se pulsa «Publicar»
- **THEN** no se publica, y se enseña lo que ha cambiado

#### Scenario: Sin cambios

- **GIVEN** un borrador que dice lo mismo que lo publicado
- **WHEN** alguien abre «Publicar»
- **THEN** la página lo dice, y no hay nada que publicar

### Requirement: Qué cambia

Si ya había una versión, antes de publicar otra se debe (MUST) decir qué preguntas son nuevas, cuáles cambian y cuáles se quitan, y qué pasa con las respuestas
que ya hay. Esas respuestas no se deben (MUST NOT) modificar.

#### Scenario: Una pregunta que se quita

- **GIVEN** un formulario con tres respuestas
- **WHEN** alguien quita una pregunta y abre «Publicar»
- **THEN** ve que se quita, y que lo ya respondido se conserva

#### Scenario: Otro texto

- **WHEN** alguien cambia el texto de una pregunta y abre «Publicar»
- **THEN** ve el texto nuevo y el que tenía

### Requirement: Dejar de recibir respuestas

Quien creó un formulario debe (MUST) poder dejar de recibir respuestas en cualquier momento, y volver a recibirlas en la misma dirección. Las que ya hay se
siguen viendo. Publicar una versión no debe (MUST NOT) abrir un formulario cerrado.

#### Scenario: Cerrar

- **GIVEN** un formulario que recibe respuestas
- **WHEN** quien lo creó deja de recibirlas
- **THEN** quien abre la dirección ve que ya no se puede responder

#### Scenario: Volver a abrir

- **GIVEN** un formulario cerrado
- **WHEN** quien lo creó vuelve a recibir respuestas
- **THEN** se puede responder en la misma dirección

#### Scenario: Un borrador

- **WHEN** alguien intenta abrir a las respuestas un formulario que nunca se ha publicado
- **THEN** el servidor no lo acepta

### Requirement: Salir en la página de inicio

Quien creó un formulario debe (MUST) poder decidir si sale en la página de inicio de la universidad. Al principio no debe (MUST NOT) salir.

#### Scenario: Recién publicado

- **WHEN** alguien publica un formulario por primera vez
- **THEN** no está en la página de inicio, y sí se abre con su dirección

#### Scenario: Lo pide

- **WHEN** quien lo creó marca que salga
- **THEN** está en la página de inicio, con su resumen

### Requirement: Quién va a poder responder

Antes de publicar, la página debe (MUST) decir quién podrá responder y si el formulario saldrá en la página de inicio, y llevar a donde se cambia.

#### Scenario: Una copia de un formulario con cuenta

- **GIVEN** un formulario que pide la cuenta
- **WHEN** quien lo creó hace una copia, y abre la página para publicarla
- **THEN** lee que podrá responder cualquiera que tenga la dirección, y puede ir a cambiarlo

### Requirement: Un formulario limitado, en la página de inicio

Un formulario limitado a unas personas y grupos sólo debe (MUST) salir en la página de inicio a quien está en la lista, después de entrar.

#### Scenario: Dos personas

- **GIVEN** un formulario que sale en la página de inicio y está limitado a un grupo
- **WHEN** la abre alguien del grupo que ha entrado, y también alguien que no ha entrado
- **THEN** la primera persona lo ve en la lista, y la segunda no

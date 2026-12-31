# my-forms Specification

## Purpose

La página donde cada persona encuentra los formularios que ha creado y los que otras han compartido con ella.

## Requirements

### Requirement: Los formularios de una persona

Quien ha entrado debe (MUST) ver en una página los formularios que ha creado y los que han compartido con ella, y ninguno más. De cada uno, su título, su
dirección, si es un borrador, recibe respuestas o está cerrado, cuántas tiene, cuándo llegó la última y de quién es. Los que han cambiado o han recibido algo más
tarde van primero.

#### Scenario: Suyos y compartidos

- **GIVEN** una persona que ha creado un formulario y puede ver las respuestas de otro
- **WHEN** abre «Mis formularios»
- **THEN** ve los dos, y de quién es cada uno
- **AND** no ve los de los demás

#### Scenario: Un borrador

- **GIVEN** una persona que acaba de crear un formulario
- **WHEN** abre «Mis formularios»
- **THEN** es el primero, y pone que es un borrador

#### Scenario: Uno cerrado

- **GIVEN** un formulario con respuestas que ya no recibe más
- **WHEN** quien lo creó abre «Mis formularios»
- **THEN** pone que está cerrado, y puede ver las respuestas

#### Scenario: Ninguno

- **WHEN** una persona que no tiene ninguno abre «Mis formularios»
- **THEN** la página lo dice, y explica qué habrá ahí
- **AND** si puede crear formularios, tiene cómo crear el primero

#### Scenario: En un móvil

- **WHEN** la página se abre en una ventana de 320 píxeles
- **THEN** se lee todo sin desplazarse hacia los lados

### Requirement: Ir a las respuestas

Desde cada formulario publicado de la lista se debe (MUST) poder ir a sus respuestas y, si las recibe, también abrirlo como quien lo responde.

#### Scenario: Ver las respuestas

- **WHEN** alguien pulsa «Ver respuestas» en uno de sus formularios
- **THEN** ve la tabla con sus respuestas

### Requirement: Ir a editarlo

Quien puede editar un formulario debe (MUST) poder ir a hacerlo desde la lista. En los que sólo puede ver no debe (MUST NOT) aparecer.

#### Scenario: Uno propio y uno compartido

- **GIVEN** una persona que ha creado un formulario y sólo puede ver las respuestas de otro
- **WHEN** abre «Mis formularios»
- **THEN** sólo el suyo se puede editar
- **AND** en el otro pone de quién es, y que sólo lo puede ver

### Requirement: Cada persona ve sus páginas

A quien no puede crear formularios ni ver las respuestas de ninguno no se le debe (MUST NOT) ofrecer **Mis formularios** entre sus páginas.

#### Scenario: Alguien que sólo responde

- **GIVEN** alguien sin permiso para crear formularios, con quien no se ha compartido ninguno
- **WHEN** entra en **Mis envíos**
- **THEN** esa es la única página que se le ofrece

### Requirement: Eliminar un formulario

Quien creó un formulario debe (MUST) poder eliminarlo. Durante 30 días debe (MUST) estar en su papelera con todo lo que tiene. Mientras tanto nadie debe (MUST NOT) poder responderlo ni ver sus respuestas, y su dirección no debe
(MUST NOT) quedar libre.

#### Scenario: Uno que ya no se usa

- **GIVEN** un formulario con 128 respuestas, compartido con otra persona
- **WHEN** quien lo creó pulsa «Eliminar el formulario» en sus ajustes, y lo confirma
- **THEN** ya no está en «Mis formularios» de nadie, y quien abre su dirección lee que no existe
- **AND** quien lo creó lee hasta cuándo estará en la papelera

#### Scenario: Se ha equivocado

- **GIVEN** un formulario que recibía respuestas, y que alguien acaba de eliminar
- **WHEN** pulsa «Deshacer»
- **THEN** está otra vez en su lista, y recibe respuestas

#### Scenario: Quien había respondido

- **GIVEN** alguien que respondió con su cuenta a un formulario que está en la papelera
- **WHEN** abre «Mis envíos»
- **THEN** lo que envió sigue ahí

### Requirement: Recuperar un formulario

Quien eliminó un formulario debe (MUST) poder recuperarlo de la papelera con su dirección, sus respuestas y sus ajustes. Si estaba publicado debe (MUST) volver cerrado.

#### Scenario: Tres semanas después

- **GIVEN** un formulario que se eliminó hace tres semanas
- **WHEN** quien lo creó abre la papelera y pulsa «Recuperar»
- **THEN** vuelve a estar en «Mis formularios» con sus respuestas, cerrado
- **AND** desde el aviso puede ir a sus ajustes, para abrirlo

#### Scenario: Recupera un borrador

- **GIVEN** un borrador que está en la papelera
- **WHEN** se recupera
- **THEN** vuelve a ser un borrador

### Requirement: Borrar un formulario del todo

A los 30 días, un formulario de la papelera se debe (MUST) borrar con sus respuestas, sus ficheros y todo lo demás. Quien lo creó debe (MUST) poder hacerlo antes, después de leer cuántas respuestas se borran. Entonces su
dirección debe (MUST) quedar libre.

#### Scenario: No quiere esperar

- **WHEN** quien lo eliminó pulsa «Borrar del todo» en la papelera
- **THEN** lee que se borran también sus 312 respuestas, y que no se puede recuperar
- **AND** al confirmarlo no queda nada

#### Scenario: Las respuestas se tienen que conservar

- **GIVEN** una instalación con `DELETE_SUBMISSIONS=no`
- **WHEN** quien creó un formulario que ya tiene respuestas abre sus ajustes
- **THEN** lee que no se puede eliminar, y no hay botón para hacerlo
- **AND** los que ya estaban en la papelera con respuestas no se borran a los 30 días

### Requirement: Encontrar un formulario entre muchos

Quien tiene formularios propios y de otras personas debe (MUST) poder ver sólo los suyos, sólo los que puede editar o sólo los que puede ver. Con muchos, debe (MUST) poder buscar uno por su título o por
su dirección, sin que importen las mayúsculas ni las tildes.

#### Scenario: Sólo los suyos

- **GIVEN** una persona con ocho formularios suyos y seis de otras personas
- **WHEN** elige «Míos»
- **THEN** ve ocho

#### Scenario: Uno del que recuerda una palabra

- **WHEN** busca «jardin»
- **THEN** ve «Visitas guiadas al jardín botánico»

#### Scenario: No hay ninguno

- **WHEN** busca algo que no está en ninguno
- **THEN** la página lo dice, y ofrece volver a verlos todos

### Requirement: Los que están abiertos a toda la universidad

Un formulario al que puede entrar toda la universidad no debe (MUST NOT) salir en «Mis formularios» de quien no lo ha abierto nunca. Desde que lo abre, debe (MUST) salir, mientras siga abierto.

#### Scenario: La primera vez

- **GIVEN** un formulario abierto a toda la universidad
- **WHEN** alguien que no está en su lista abre su dirección
- **THEN** desde entonces lo tiene en «Mis formularios»

#### Scenario: Se cierra después

- **WHEN** quien lo creó elige que sólo entre quien está en la lista
- **THEN** ya no sale en «Mis formularios» de quien no está en ella

### Requirement: Los que otra persona quiere pasar

«Mis formularios» debe (MUST) decir qué formularios le quieren pasar a quien la abre, o a un grupo en el que está, quién y hasta cuándo, con cómo verlos. Debe (MUST) decirlo también si no tiene ninguno.

#### Scenario: Le quieren pasar uno

- **GIVEN** una persona sin formularios a la que le quieren pasar uno
- **WHEN** entra en Kadu Forms
- **THEN** llega a «Mis formularios», donde lee quién se lo quiere pasar y hasta cuándo puede contestar

#### Scenario: Ya ha contestado

- **WHEN** lo acepta o dice que no
- **THEN** el aviso ya no sale

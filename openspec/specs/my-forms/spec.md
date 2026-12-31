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
su dirección, sin que importen las mayúsculas ni las tildes. La búsqueda debe (MUST) mirar en todos, aunque se esté viendo sólo una parte.

#### Scenario: Sólo los suyos

- **GIVEN** una persona con ocho formularios suyos y seis de otras personas
- **WHEN** elige «Míos»
- **THEN** ve ocho

#### Scenario: Uno del que recuerda una palabra

- **WHEN** busca «jardin»
- **THEN** ve «Visitas guiadas al jardín botánico»

#### Scenario: Uno que no está en la parte que ve

- **GIVEN** una colección abierta
- **WHEN** se busca un formulario que no está en ella
- **THEN** lo encuentra
- **AND** al borrar lo que ha escrito vuelve a ver la colección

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

### Requirement: Las colecciones de cada persona

Quien usa «Mis formularios» debe (MUST) poder juntar formularios en colecciones con nombre, y un formulario debe (MUST) poder estar en varias. Sólo las debe (MUST) ver quien las hace, y no deben (MUST NOT) cambiar nada en los formularios ni en
quién entra en ellos. Dos de la misma persona no deben (MUST NOT) llamarse igual, sin mirar mayúsculas ni tildes.

#### Scenario: Los de un curso

- **GIVEN** una persona con catorce formularios
- **WHEN** crea «Curso 2026-27» y añade cinco
- **THEN** la colección sale al lado de la lista, y al elegirla ve esos cinco

#### Scenario: Un nombre que ya tiene

- **GIVEN** una persona con una colección que se llama «Curso»
- **WHEN** crea otra que se llama «CURSO»
- **THEN** lee que ya tiene una con ese nombre, y no se crea

#### Scenario: Uno que está en dos

- **GIVEN** un formulario que está en «Biblioteca» y en «Curso 2026-27»
- **WHEN** se quita de «Biblioteca»
- **THEN** sigue en «Curso 2026-27» y en la lista

#### Scenario: Crear un formulario con una abierta

- **GIVEN** la colección «Curso 2026-27» abierta
- **WHEN** alguien pulsa «Crear formulario» y lo crea, de cualquiera de las maneras que hay
- **THEN** el formulario está en esa colección

#### Scenario: Deja de poder entrar en uno

- **GIVEN** un formulario de otra persona que está en una colección propia
- **WHEN** su dueño quita a quien tiene la colección, y un mes después la vuelve a añadir
- **THEN** mientras tanto no sale en la colección, y después vuelve a estar

### Requirement: Poner y quitar varios a la vez

En la lista se debe (MUST) poder elegir varios formularios y ponerlos en una o varias colecciones, sin quitarlos de las que ya tienen, o quitarlos de la que está abierta. Después se debe (MUST) poder deshacer, y entonces cada uno debe (MUST)
quedar donde estaba.

#### Scenario: Tres a la vez

- **WHEN** alguien pulsa «Elegir varios», elige tres y los pone en «Curso 2026-27»
- **THEN** están en ella, y lee cuántos ha puesto y dónde

#### Scenario: Uno ya estaba

- **GIVEN** tres formularios elegidos, uno de ellos ya en la colección
- **WHEN** se ponen en ella y se pulsa «Deshacer»
- **THEN** el que ya estaba sigue ahí, y los otros dos no

#### Scenario: Buscar mientras se elige

- **GIVEN** dos formularios elegidos
- **WHEN** se busca otro y se elige también
- **THEN** son tres los elegidos

### Requirement: Cambiar, copiar y eliminar una colección

A una colección se le debe (MUST) poder cambiar el nombre. Eliminarla no debe (MUST NOT) eliminar ninguno de sus formularios, y se debe (MUST) poder deshacer. Quien puede crear formularios debe (MUST) poder copiarla: se crea otra con una copia
de cada formulario que puede editar, en borrador y sin respuestas.

#### Scenario: El curso siguiente

- **GIVEN** una colección con cuatro formularios propios y uno que sólo se puede ver
- **WHEN** quien la tiene la copia
- **THEN** antes lee que se copian cuatro, y por qué uno no
- **AND** tiene otra colección con cuatro borradores suyos, y la primera no ha cambiado

#### Scenario: Eliminar una por error

- **WHEN** alguien elimina una colección y pulsa «Deshacer»
- **THEN** vuelve a estar, con los mismos formularios

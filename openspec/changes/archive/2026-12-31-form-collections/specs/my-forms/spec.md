# my-forms Specification

## ADDED Requirements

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

## MODIFIED Requirements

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

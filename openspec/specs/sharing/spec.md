# sharing Specification

## Purpose

Con quién comparte un formulario quien lo creó, y qué puede hacer con él cada persona.

## Requirements

### Requirement: Compartir un formulario

Quien creó un formulario debe (MUST) poder decir quién más entra en él, escribiendo su correo, y si lo puede editar o sólo ver sus respuestas. Debe (MUST) poder cambiarlo después. Quien entra en un
formulario debe (MUST) ver quién más puede.

#### Scenario: Con alguien que ya ha entrado alguna vez

- **WHEN** quien creó el formulario añade el correo de esa persona
- **THEN** esa persona tiene el formulario en «Mis formularios», y puede hacer con él lo que se ha elegido

#### Scenario: Con alguien que no ha entrado nunca

- **WHEN** quien creó el formulario añade su correo
- **THEN** la lista dice que aún no ha entrado
- **AND** cuando entra por primera vez con ese correo, ya puede verlo

#### Scenario: Un correo mal escrito

- **WHEN** se escribe algo que no es un correo ni un grupo
- **THEN** no se añade a nadie, y se explica junto al campo

#### Scenario: Quien sólo puede verlas

- **WHEN** una persona que sólo puede ver las respuestas abre «Personas»
- **THEN** ve quién más entra y de quién es el formulario, y no puede cambiar la lista

#### Scenario: Otro permiso

- **GIVEN** una persona que sólo puede ver las respuestas
- **WHEN** quien creó el formulario elige que lo edite
- **THEN** lo puede cambiar desde su siguiente petición

### Requirement: Dejar de compartirlo

Quien creó el formulario debe (MUST) poder quitar a cualquiera, y deshacerlo si se ha equivocado. Debe (MUST) valer desde la siguiente petición de esa persona. Si sigue entrando por un grupo, se debe
(MUST) decir.

#### Scenario: Tenía la página abierta

- **GIVEN** una persona que está viendo las respuestas
- **WHEN** quien creó el formulario la quita, y ella abre otra
- **THEN** ya no la ve

#### Scenario: Por error

- **WHEN** quien creó el formulario quita a alguien y pulsa «Deshacer»
- **THEN** esa persona vuelve a poder entrar, con el permiso que tenía

#### Scenario: También está en un grupo

- **GIVEN** un formulario compartido con una persona y con un grupo en el que está
- **WHEN** quien creó el formulario quita a la persona
- **THEN** lee que sigue entrando por ese grupo

### Requirement: El correo tiene que estar comprobado

Lo que se comparte con un correo no se debe (MUST NOT) dar a quien ha entrado con esa dirección si el servicio de cuentas no la ha comprobado.

#### Scenario: Una dirección que alguien ha escrito en su cuenta

- **GIVEN** un formulario compartido con el correo de otra persona
- **WHEN** alguien pone ese correo en su propia cuenta, sin comprobar, y entra
- **THEN** no ve el formulario

### Requirement: Lo que puede hacer cada persona

Quien puede editar un formulario debe (MUST) poder hacer lo mismo que quien lo creó, menos eliminarlo, eliminar respuestas y decidir quién entra. Quien sólo puede ver las respuestas no debe (MUST NOT)
poder cambiar nada, ni ver un borrador que no se ha publicado. El servidor lo debe (MUST) comprobar en cada petición.

#### Scenario: Quien edita

- **GIVEN** una persona que puede editar un formulario que no ha creado
- **WHEN** cambia una pregunta y lo publica
- **THEN** quien responde ve lo nuevo

#### Scenario: Quiere eliminarlo

- **GIVEN** una persona que puede editar un formulario que no ha creado
- **WHEN** abre «Ajustes»
- **THEN** lee de quién es, con cómo escribirle, y no hay ningún botón para eliminar

#### Scenario: Quien sólo ve

- **WHEN** una persona que sólo puede ver las respuestas abre el formulario
- **THEN** tiene «Respuestas» y «Personas», y ninguna otra página

### Requirement: Compartir con un grupo

Un formulario se debe (MUST) poder compartir con un grupo de la universidad: entra cualquiera que esté en él. Si alguien puede entrar de varias maneras, debe (MUST) valer la que más le deja hacer.

#### Scenario: Llega alguien nuevo

- **GIVEN** un formulario que un grupo puede editar
- **WHEN** entra por primera vez alguien de ese grupo
- **THEN** tiene el formulario en «Mis formularios», y lo puede editar

#### Scenario: Un grupo del que no ha entrado nadie

- **WHEN** quien creó el formulario escribe el nombre de un grupo que no se conoce
- **THEN** se añade, y lee que lo compruebe, por si quería escribir el nombre de una persona

### Requirement: Decírselo a quien se añade

Si la instalación envía correos, a quien se añade por su correo le debe (MUST) llegar uno que dice quién lo ha hecho, a qué formulario, qué puede hacer y dónde está. No debe (MUST NOT) llegar si cambia
lo que puede hacer, ni si ya no puede entrar. A un grupo no se le debe (MUST NOT) escribir.

#### Scenario: La primera vez

- **WHEN** Inés añade a Marcos para que edite «Préstamo de material audiovisual»
- **THEN** a Marcos le llega «Inés te ha añadido a «Préstamo de material audiovisual»», con el enlace
- **AND** si contesta, la respuesta le llega a Inés

#### Scenario: Demasiadas personas

- **GIVEN** alguien que hoy ya ha añadido a cien personas
- **WHEN** añade a otra
- **THEN** no se añade, y lee por qué

#### Scenario: No se envían correos

- **GIVEN** una instalación sin servidor de correo
- **WHEN** alguien añade a una persona
- **THEN** lee que no le llega ningún aviso, y que se lo tiene que decir

### Requirement: Dejar el formulario de otra persona

Quien entra en un formulario que no ha creado debe (MUST) poder dejarlo, después de confirmarlo. Si entra sólo por un grupo, debe (MUST) leer por cuál.

#### Scenario: Ya no le toca

- **WHEN** una persona pulsa «Dejar este formulario» y lo confirma
- **THEN** vuelve a «Mis formularios», y ese ya no está

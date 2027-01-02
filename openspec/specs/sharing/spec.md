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

Quien creó el formulario debe (MUST) poder quitar a cualquiera, y deshacerlo si se ha equivocado. Debe (MUST) valer desde la siguiente petición de esa persona. Si sigue entrando por un grupo, o porque
está abierto a toda la universidad, se debe (MUST) decir.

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

Quien entra en un formulario que no ha creado debe (MUST) poder dejarlo, después de confirmarlo. Si entra sólo por un grupo, debe (MUST) leer por cuál. Si está abierto a toda la universidad, debe (MUST)
poder quitarlo de su lista.

#### Scenario: Ya no le toca

- **WHEN** una persona pulsa «Dejar este formulario» y lo confirma
- **THEN** vuelve a «Mis formularios», y ese ya no está

### Requirement: Entrar con un enlace

Quien creó un formulario debe (MUST) poder crear un enlace con el que se entra en él, eligiendo antes si deja editar o sólo ver las respuestas. Quien lo abre debe (MUST) entrar con su cuenta, y se queda
en la lista. Se debe (MUST) poder anular para siempre, sin que pierda el acceso quien ya ha entrado.

#### Scenario: Un equipo

- **GIVEN** un enlace para editar el formulario
- **WHEN** lo abre alguien que aún no había entrado con su cuenta
- **THEN** entra con ella, llega al formulario y lee que ya lo puede editar
- **AND** quien lo creó ve en la lista que entró con el enlace

#### Scenario: Ya podía hacer más

- **GIVEN** una persona que edita el formulario
- **WHEN** abre el enlace para ver las respuestas
- **THEN** lo sigue pudiendo editar

#### Scenario: El enlace, anulado

- **WHEN** alguien abre un enlace que se ha anulado
- **THEN** lee que ya no vale, y qué puede hacer
- **AND** quienes entraron con él siguen en la lista

#### Scenario: Quitar a quien entró con él

- **GIVEN** un enlace que sigue valiendo
- **WHEN** quien creó el formulario quita a alguien que entró con él
- **THEN** lee que puede volver a entrar mientras no lo anule

#### Scenario: Todavía es un borrador

- **WHEN** alguien abre el enlace para ver las respuestas de un formulario que no se ha publicado nunca
- **THEN** lee que las podrá ver cuando se publique

### Requirement: Abrirlo a toda la universidad

Quien creó un formulario debe (MUST) poder dejar que vea las respuestas, o que lo edite, cualquiera que entre con su cuenta. Antes se debe (MUST) preguntar, diciendo cuántas respuestas se van a ver.
Quien entra así no debe (MUST NOT) salir en la lista. Se debe (MUST) poder cerrar, y vale desde la siguiente petición.

#### Scenario: Se abre

- **GIVEN** un formulario con 128 respuestas
- **WHEN** quien lo creó elige que las vea toda la universidad
- **THEN** se le pregunta, con cuántas son y los datos personales que pueden llevar
- **AND** si lo confirma, «Personas» lo dice mientras siga abierto

#### Scenario: Se cierra

- **GIVEN** alguien que está viendo las respuestas porque está abierto
- **WHEN** quien lo creó elige «Nada»
- **THEN** no se le pregunta, y esa persona ya no puede abrir otra

#### Scenario: Quien está en la lista puede más

- **GIVEN** un formulario que toda la universidad puede ver y una persona puede editar
- **WHEN** esa persona lo abre
- **THEN** lo puede editar

### Requirement: Pasar un formulario

La persona de la que es un formulario debe (MUST) poder pasárselo a otra por su correo, eligiendo si después lo edita, sólo ve las respuestas o lo deja. No cambia nada hasta que la otra lo acepta, y debe
(MUST) tener catorce días. Al aceptarlo pasa a poder todo lo que podía quien lo creó, y no deben (MUST NOT) cambiar la dirección, las respuestas ni quién más entra.

#### Scenario: Lo acepta

- **GIVEN** un formulario de Inés, que elige seguir editándolo y se lo quiere pasar a Marcos
- **WHEN** Marcos lo acepta
- **THEN** es de Marcos, que puede eliminarlo y decidir quién entra
- **AND** Inés lo edita, y su dirección sigue siendo la misma

#### Scenario: Antes de contestar

- **WHEN** Marcos abre lo que le ha llegado
- **THEN** ve cuántas respuestas tiene, quién puede entrar, qué contacto se lee, hasta cuándo puede contestar y qué le tocará hacer

#### Scenario: Dice que no

- **WHEN** Marcos dice que no
- **THEN** sigue siendo de Inés, que lo lee en «Personas»

#### Scenario: No contesta

- **GIVEN** una petición de hace quince días
- **WHEN** Marcos la abre
- **THEN** lee que ya no se puede aceptar
- **AND** sigue siendo de Inés, que puede pedírselo a otra persona

#### Scenario: Quien lo pidió cambia de idea

- **WHEN** Inés cancela la petición
- **THEN** Marcos ya no lo puede aceptar

#### Scenario: Quien edita no lo puede pasar

- **GIVEN** una persona que puede editar un formulario que no es suyo
- **WHEN** abre «Personas»
- **THEN** no puede pasarlo a nadie

### Requirement: Un formulario de un grupo

Un formulario se debe (MUST) poder pasar a un grupo de la universidad. Lo acepta cualquiera que esté en él, y nadie puede decir que no por los demás. Desde entonces cualquiera del grupo debe (MUST) poder
hacerlo todo. Si quien lo pasa ya está en el grupo, no hace falta que lo acepte nadie, pero se le debe (MUST) preguntar antes.

#### Scenario: Lo acepta una persona del grupo

- **GIVEN** un formulario que se quiere pasar a «Servicio de Audiovisuales»
- **WHEN** lo acepta alguien de ese grupo
- **THEN** cualquiera del grupo puede eliminarlo, y en «Mis formularios» pone que es de su grupo

#### Scenario: Al grupo propio

- **GIVEN** una persona a la que se avisa por correo de las respuestas
- **WHEN** pasa el formulario a un grupo en el que está, y lo confirma
- **THEN** ya es del grupo, y le siguen llegando los avisos

#### Scenario: Un grupo que no se conoce

- **WHEN** se escribe el nombre de un grupo del que no ha entrado nadie
- **THEN** no se pide nada, y se explica junto al campo

### Requirement: Avisar al pasar un formulario

Si la instalación envía correos, a la persona a la que se le quiere pasar un formulario le debe (MUST) llegar uno con el enlace para contestar. A quien lo pidió le debe (MUST) llegar uno cuando se acepta, se rechaza o termina el
plazo. A un grupo no se le debe (MUST NOT) escribir.

#### Scenario: Se acepta

- **WHEN** Marcos acepta el formulario de Inés
- **THEN** a Inés le llega un correo que dice de quién es ahora y qué puede hacer ella

#### Scenario: Se cancela antes de que salga

- **WHEN** Inés cancela la petición antes de que salga el correo
- **THEN** a Marcos no le llega nada

### Requirement: Ver sólo algunas respuestas

Quien tiene un formulario debe (MUST) poder hacer que una persona o un grupo vea sólo las respuestas que tienen alguna de unas opciones en una pregunta. Con ésas debe (MUST) poder hacer lo mismo que quien ve todas.

#### Scenario: Una facultad

- **GIVEN** un formulario que pregunta la facultad, con respuestas de varias
- **WHEN** quien lo tiene añade a una persona, elige «Ver sólo algunas» y marca «Derecho»
- **THEN** esa persona ve las de Derecho y las puede revisar, y encima de la tabla lee cuáles son las suyas

#### Scenario: Cambiar cuáles

- **GIVEN** una persona que ve sólo las de Derecho
- **WHEN** quien tiene el formulario le marca también «Ciencias»
- **THEN** ve desde ese momento las de las dos, también las que ya habían llegado

#### Scenario: Sin opciones

- **WHEN** el formulario no tiene ninguna pregunta en la que se elija entre opciones
- **THEN** «Ver sólo algunas» no está entre lo que se puede elegir

#### Scenario: Entra de dos maneras

- **GIVEN** una persona que ve las de Derecho, y que está en un grupo que ve las de Ciencias
- **WHEN** abre las respuestas
- **THEN** ve las de las dos facultades

### Requirement: Las respuestas que no le tocan

A quien ve sólo algunas respuestas, Kadu Forms no le debe (MUST NOT) enseñar las demás, ni decirle cuántas hay ni que existen. Lo debe (MUST) comprobar el servidor cada vez que se leen, con lo que ponen en ese momento.

#### Scenario: Con su número

- **GIVEN** una persona que ve sólo las de Derecho
- **WHEN** abre la dirección de una respuesta de Ciencias
- **THEN** lee que no existe, igual que con un número inventado

#### Scenario: El resumen y las descargas

- **WHEN** esa persona abre el resumen o descarga las respuestas
- **THEN** sólo están las de Derecho, y las cuentas son de ésas
- **AND** no lee cuántas plazas quedan en cada opción, que se cuentan con todas

#### Scenario: Un aviso

- **GIVEN** que ha pedido que se le avise por correo
- **WHEN** llega una respuesta de Ciencias
- **THEN** no recibe ningún correo

#### Scenario: La respuesta cambia

- **WHEN** quien respondió corrige una de Derecho y pone Ciencias
- **THEN** quien ve sólo las de Derecho deja de verla

### Requirement: Ver sólo el resumen

Quien tiene un formulario debe (MUST) poder hacer que una persona o un grupo vea sólo su resumen, con los filtros y las comparaciones. No debe (MUST NOT) poder abrir, descargar ni cambiar ninguna respuesta, ni recibir avisos de las que llegan.

#### Scenario: La dirección de un centro

- **GIVEN** una encuesta con 120 respuestas
- **WHEN** quien la tiene añade a una persona y elige «Ver sólo el resumen»
- **THEN** esa persona tiene la encuesta en «Mis formularios», y al abrirla ve los gráficos de las 120
- **AND** no tiene la tabla, ni las dudas, ni nada que revisar

#### Scenario: Con la dirección de una respuesta

- **WHEN** esa persona abre la dirección de una respuesta, o de una descarga
- **THEN** no la ve

#### Scenario: Entra también de otra manera

- **GIVEN** una persona que ve sólo el resumen, y que está en un grupo que ve las respuestas
- **WHEN** abre el formulario
- **THEN** ve las respuestas

#### Scenario: Recibía avisos

- **GIVEN** una persona que veía las respuestas y recibía un correo con cada una
- **WHEN** quien tiene el formulario le deja ver sólo el resumen
- **THEN** no le llega ninguno más

### Requirement: El resumen no enseña una respuesta

A quien ve sólo el resumen, Kadu Forms no le debe (MUST NOT) enseñar lo que alguien ha escrito con sus palabras ni los ficheros, ni lo que han respondido una o dos personas. Debe (MUST) decirle por qué no está.

#### Scenario: Un texto

- **GIVEN** una pregunta que se responde escribiendo, con 40 respuestas
- **WHEN** abre el resumen quien ve sólo el resumen
- **THEN** pone que son 40, y que lo escrito sólo lo lee quien puede ver las respuestas

#### Scenario: Un filtro que deja dos

- **WHEN** elige en los gráficos opciones que sólo cumplen dos respuestas
- **THEN** no ve ningún gráfico, y lee que hay menos de tres
- **AND** puede quitar el filtro

#### Scenario: Un grupo pequeño

- **WHEN** compara según la facultad, y de una sólo hay una respuesta
- **THEN** esa facultad no está, y debajo del gráfico pone que falta un grupo

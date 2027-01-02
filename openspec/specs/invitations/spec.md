# invitations Specification

## Purpose

Escribir por correo a quienes tienen que responder un formulario, saber si lo han hecho sin saber qué, y recordárselo a quien falta. Compartir la dirección de otras formas está en `distribution`.

## Requirements

### Requirement: Invitar por correo

Quien creó un formulario publicado debe (MUST) poder invitar por correo a muchas personas a la vez. Cada una debe (MUST) recibir un correo sólo para ella, con su propio enlace, y no debe (MUST NOT) ver a quién más se ha invitado.

#### Scenario: Pega una lista

- **GIVEN** una lista copiada de una hoja de cálculo, con un correo mal escrito, uno repetido y otro que ya tenía su invitación
- **WHEN** quien creó el formulario la pega
- **THEN** lee cuántas personas va a invitar, cuál está mal y en qué línea, y que nadie recibirá dos
- **AND** puede quitar cada grupo de una vez

#### Scenario: Antes de enviar

- **WHEN** quien creó el formulario pulsa «Enviar»
- **THEN** se le pregunta si quiere enviar a ese número de personas, y nada sale hasta que lo confirma

#### Scenario: Cierra la página

- **GIVEN** unas invitaciones que se están enviando
- **WHEN** quien las ha enviado cierra la página
- **THEN** se siguen enviando, y al volver ve cuántas han salido

#### Scenario: No hay servidor de correo

- **GIVEN** una instalación sin servidor de correo
- **WHEN** quien creó el formulario abre «Compartir»
- **THEN** lee que no se puede invitar y por qué, y no hay un botón que no haga nada

### Requirement: Qué dice la invitación

El correo debe (MUST) decir quién invita, de qué es el formulario, hasta cuándo se puede responder, qué sabrá quien invita y cómo no recibir más. El asunto y el mensaje los escribe quien invita, que debe (MUST) poder verlo antes y enviarse una prueba.

#### Scenario: Una prueba

- **GIVEN** alguien con el correo de su cuenta comprobado
- **WHEN** pulsa «Enviarme una prueba»
- **THEN** recibe el correo como lo verán las demás personas, y su enlace no cuenta como el de nadie

#### Scenario: Contesta al correo

- **WHEN** una persona invitada contesta
- **THEN** su mensaje le llega a quien la invitó, si su correo está comprobado

#### Scenario: Un formulario en otro idioma

- **GIVEN** un formulario escrito en gallego
- **WHEN** se invita a alguien
- **THEN** lo que el correo dice por sí solo está en gallego

### Requirement: Saber quién ha respondido

Quien invita debe (MUST) ver de cada persona si ha respondido, si falta o si no se le ha podido enviar y por qué. No se debe (MUST NOT) decir cuál es su respuesta ni cuándo la envió.

#### Scenario: Responde con su enlace

- **GIVEN** una persona invitada a un formulario que no pide la cuenta
- **WHEN** abre su enlace y responde
- **THEN** en las invitaciones pone que ha respondido
- **AND** en las respuestas no pone de quién es la suya

#### Scenario: Responde sin su enlace, con la cuenta

- **GIVEN** un formulario que pide la cuenta
- **WHEN** una persona invitada entra en la dirección del formulario con la cuenta de ese correo y responde
- **THEN** también pone que ha respondido

#### Scenario: Una dirección que no existe

- **WHEN** el servidor de correo dice que esa dirección no existe
- **THEN** se lee eso junto a su correo, y las demás se siguen enviando

#### Scenario: Copia la dirección de la página

- **GIVEN** una persona que ha abierto su enlace
- **WHEN** copia la dirección que ve en el navegador y se la pasa a otra
- **THEN** la dirección copiada no lleva su código

### Requirement: Con respuestas anónimas

En un formulario anónimo sólo se debe (MUST) decir cuántas personas han respondido, de tres en tres, y no quiénes. Nada de lo que se ve o se hace debe (MUST NOT) permitir deducirlo.

#### Scenario: Muy pocas personas

- **GIVEN** un formulario anónimo y cuatro personas invitadas
- **WHEN** quien las invitó mira las invitaciones
- **THEN** lee que no se dice cuántas han respondido, y por qué

#### Scenario: Llega una más

- **GIVEN** un formulario anónimo con veinte personas invitadas, de las que han respondido seis
- **WHEN** responde otra
- **THEN** quien las invitó sigue leyendo que han respondido seis o más

#### Scenario: Invita a alguien para saber si había respondido

- **GIVEN** una persona que ya ha respondido un formulario anónimo
- **WHEN** quien lo gestiona la invita, y después pulsa «Recordárselo»
- **THEN** lee lo mismo que si no hubiera respondido, y a esa persona no le llega el recordatorio

#### Scenario: Quita a alguien

- **GIVEN** un formulario anónimo con invitaciones
- **WHEN** quien invitó quita a una persona
- **THEN** su dirección desaparece de la lista
- **AND** los números de arriba no cambian

#### Scenario: Se lo recuerda a quien falte

- **WHEN** quien invitó envía el recordatorio de un formulario anónimo
- **THEN** le llega sólo a quien no ha respondido
- **AND** no se dice a cuántas personas ni a cuáles

### Requirement: Recordárselo a quien falta

Quien invita debe (MUST) poder enviar otro correo sólo a quien no ha respondido. Nadie debe (MUST NOT) recibir dos en menos de un día.

#### Scenario: Alguien responde mientras se envía

- **GIVEN** un recordatorio que todavía no ha salido
- **WHEN** esa persona responde
- **THEN** ya no se le envía

#### Scenario: Acaba de invitar

- **WHEN** quien invitó abre las invitaciones una hora después
- **THEN** el botón para recordárselo está apagado, y pone que podrá cuando pase un día

### Requirement: No querer más correos

Cada invitación debe (MUST) llevar cómo no recibir más de ese formulario, sin entrar con la cuenta. Quien invita lo debe (MUST) ver, y no lo debe (MUST NOT) poder cambiar.

#### Scenario: Desde el correo

- **WHEN** una persona pulsa «No quiero más correos de este formulario» y lo confirma
- **THEN** no le llega ningún recordatorio, y puede responder igual

#### Scenario: Lo ha abierto un antivirus

- **GIVEN** un programa que abre los enlaces de los correos para mirarlos
- **WHEN** abre el de no recibir más
- **THEN** no cambia nada, porque hay que pulsar el botón

#### Scenario: Se arrepiente

- **WHEN** esa persona vuelve a abrir el mismo enlace y pulsa «Volver a recibir correos»
- **THEN** vuelve a recibirlos

### Requirement: Quitar a quien se invitó

Quien invita debe (MUST) poder quitar a una persona, y deshacerlo durante un día.

#### Scenario: Antes de que salga su correo

- **GIVEN** una invitación que todavía no ha salido
- **WHEN** quien invitó quita a esa persona
- **THEN** no se le envía nada

#### Scenario: Ya lo había recibido

- **WHEN** quien invitó quita a una persona que ya tenía su invitación
- **THEN** no recibe ninguno más, y su enlace sigue sirviendo para responder

### Requirement: Si el servidor de correo falla

Si el servidor de correo no funciona, las invitaciones deben (MUST) esperar y volver a intentarse. No se debe (MUST NOT) decir de ninguna persona que no se le pudo enviar.

#### Scenario: Llega a su límite

- **GIVEN** trescientas invitaciones a medias
- **WHEN** el servidor de correo deja de aceptar mensajes durante diez minutos
- **THEN** salen todas cuando vuelve a aceptarlos, y nadie recibe dos

### Requirement: Un máximo de correos al día

Cada persona no debe (MUST NOT) poder escribir en un día a más gente de la que dice la instalación, contando todos sus formularios y cada vez que lo pide. Eliminar un formulario, o quitar a alguien y volver a invitarlo, no debe (MUST NOT) devolver ninguno.

#### Scenario: Elimina el formulario

- **GIVEN** alguien que hoy ya ha invitado a todas las personas que puede
- **WHEN** elimina el formulario y crea otro
- **THEN** no puede invitar a nadie más hasta mañana

#### Scenario: Invita otra vez a la misma persona

- **WHEN** alguien quita a una persona y la vuelve a invitar
- **THEN** le llega otro correo, y cuenta como otro

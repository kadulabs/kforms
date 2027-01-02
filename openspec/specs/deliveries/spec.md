# deliveries Specification

## Purpose

Repartir a cada persona lo suyo, como un certificado o una calificación, con los datos que escribe la unidad en una hoja de cálculo.

## Requirements

### Requirement: Un formulario que no responde nadie

Quien puede cambiar un formulario debe (MUST) poder elegir que no lo responda nadie. Entonces no se debe (MUST NOT) poder enviar nada, ni con su dirección ni de otra forma, y lo demás que se decide sobre quien responde no cuenta. Al elegir otra vez quién puede responder, vuelve a estar como estaba.

#### Scenario: Con la dirección de antes

- **GIVEN** un formulario que recibía respuestas y ahora lo rellena la unidad
- **WHEN** alguien envía la que tenía a medias
- **THEN** no se guarda, y la página dice que no se puede responder

#### Scenario: En la página de inicio

- **GIVEN** un formulario que salía en la página de inicio
- **WHEN** se elige que lo rellene la unidad
- **THEN** ya no sale

### Requirement: Añadir desde una hoja de cálculo

Quien puede cambiar el formulario debe (MUST) poder añadir muchas personas con una hoja de cálculo: una fila por persona, con su correo y una columna por pregunta. Antes de guardar debe (MUST) ver qué va a leer cada una y cuántas no han entrado nunca. Se guardan todas o ninguna.

#### Scenario: Los asistentes a un curso

- **GIVEN** una hoja con el correo, el nombre y las horas de doscientas personas
- **WHEN** alguien la elige
- **THEN** ve las primeras y cuántas son, y no se guarda nada hasta que lo confirma

#### Scenario: Algo está mal

- **GIVEN** una hoja en la que a una fila le falta el correo y en otra las horas pasan del máximo
- **WHEN** se elige
- **THEN** no se guarda ninguna, y se dice en qué fila está cada cosa y qué le pasa

#### Scenario: Ha cambiado mientras tanto

- **GIVEN** alguien que está viendo qué va a cambiar
- **WHEN** otra persona cambia una de esas filas y después se confirma
- **THEN** no se guarda nada, y se enseña qué cambiaría ahora

### Requirement: Volver a subir la hoja

Una fila con el número de una que ya está la debe (MUST) cambiar. Una sin número, igual que otra de la misma persona, no se debe (MUST NOT) repetir. Lo que envió una persona por su cuenta, o es de otro correo, no se debe (MUST NOT) cambiar así.

#### Scenario: Faltaba alguien

- **GIVEN** una hoja que ya se ha subido
- **WHEN** se le añade una fila al final y se sube entera
- **THEN** sólo se añade esa persona

#### Scenario: Dos cursos

- **GIVEN** una persona que ya tiene un certificado de este formulario
- **WHEN** se sube otra fila con su correo y otros datos
- **THEN** tiene los dos

### Requirement: Cada persona lee sólo lo suyo

Lo que se añade debe (MUST) leerlo la persona que entra con ese correo, si está comprobado, en la dirección del formulario y en «Mis envíos», con sus documentos. No debe (MUST NOT) saber nada de las demás. Quien no tiene nada debe (MUST) leer con qué correo ha entrado.

#### Scenario: Entra por primera vez

- **GIVEN** una fila para un correo con el que nadie había entrado nunca
- **WHEN** esa persona entra con él
- **THEN** encuentra lo suyo

#### Scenario: Con otra cuenta

- **GIVEN** alguien que ha entrado con un correo que no es el de su fila
- **WHEN** abre la dirección del formulario
- **THEN** lee que no hay nada para ese correo, y puede entrar con otra cuenta

#### Scenario: Sin haber entrado

- **WHEN** alguien abre la dirección sin entrar con su cuenta
- **THEN** sólo ve de qué es el formulario y dónde entrar

### Requirement: Para quién es cada una

Quien ve las respuestas de un formulario así debe (MUST) saber para quién es cada una, aunque esa persona no haya entrado nunca: en la tabla, al abrirla, al buscar y en las descargas.

#### Scenario: Buscar a alguien

- **GIVEN** un formulario con doscientas personas
- **WHEN** alguien busca un correo
- **THEN** encuentra lo que se ha añadido para él

### Requirement: Avisar por correo

Al guardar una hoja, quien la sube debe (MUST) poder avisar por correo a cada persona nueva, con un enlace a lo suyo. Quien no ha entrado nunca lo debe (MUST) poder leer sin cuenta. El correo no debe (MUST NOT) decir qué hay. De lo que sólo cambia no se avisa.

#### Scenario: Alguien de fuera

- **GIVEN** una persona sin cuenta en la universidad
- **WHEN** se añade lo suyo y se avisa
- **THEN** recibe un correo con un enlace que lo abre, sin entrar con ninguna cuenta

#### Scenario: Con cuenta

- **GIVEN** una persona que ya ha entrado con ese correo
- **WHEN** se le avisa
- **THEN** el enlace le lleva a lo suyo en «Mis envíos»

#### Scenario: Sin avisar

- **WHEN** se quita la marca y se guarda
- **THEN** no sale ningún correo, y cada persona lo encuentra en la dirección del formulario

### Requirement: Un máximo de avisos al día

Cada persona no debe (MUST NOT) poder avisar a más gente en un día de la que dice la instalación, contando a quien ha invitado a responder y cada vez que lo pide. Si no caben todas, no se avisa a ninguna, y la página debe (MUST) decir a cuántas se puede.

#### Scenario: No caben

- **GIVEN** alguien que hoy sólo puede escribir a cuarenta personas más
- **WHEN** elige una hoja con doscientas nuevas
- **THEN** lee que sólo puede avisar a cuarenta, y puede añadirlas sin avisar

#### Scenario: Cambia el correo de una

- **GIVEN** alguien que hoy ya no puede escribir a nadie más
- **WHEN** cambia el correo de una que ya estaba, para avisar a otra persona
- **THEN** no se cambia, y lee por qué

#### Scenario: Sin servidor de correo

- **GIVEN** una instalación que no puede enviar correos
- **WHEN** se elige una hoja
- **THEN** no se ofrece avisar, y pone que hay que enviarles la dirección

### Requirement: A quién no se ha podido avisar

Quien ve las respuestas debe (MUST) saber a quién no se ha podido avisar y por qué, sin tener que abrirlas una a una. En la de cada persona debe (MUST) leer cuándo se le avisó.

#### Scenario: Una dirección mal escrita

- **GIVEN** una hoja con un correo que no existe
- **WHEN** su servidor lo rechaza
- **THEN** encima de la tabla pone cuál es y que esa dirección no existe

### Requirement: Añadir a una persona a mano

Quien puede cambiar el formulario debe (MUST) poder añadir a una persona sin ninguna hoja, con su correo y las preguntas del formulario. No se guarda si falta algo obligatorio o algo no vale, ni si esa persona ya tiene una igual. Lo que sólo puede poner la propia persona se queda en blanco.

#### Scenario: Faltaba una

- **GIVEN** un curso cuyos certificados ya se han repartido
- **WHEN** alguien añade a mano a quien faltaba
- **THEN** esa persona recibe el aviso y lee el suyo

#### Scenario: Dos veces la misma

- **GIVEN** una persona que ya tiene una
- **WHEN** se escribe otra con los mismos datos
- **THEN** no se guarda, y pone que ya tiene una igual

### Requirement: Cambiar lo de una persona

Quien puede cambiar el formulario debe (MUST) poder cambiar a mano lo que ha añadido. Si otra persona lo ha cambiado mientras tanto no se guarda, y se dice. Lo que envió una persona por su cuenta no se debe (MUST NOT) cambiar así.

#### Scenario: Una errata

- **GIVEN** un certificado con el nombre mal escrito
- **WHEN** se corrige
- **THEN** quien lo recibió lee el nombre bueno, y no se le avisa otra vez

#### Scenario: Dos a la vez

- **GIVEN** dos personas que están cambiando el mismo
- **WHEN** la segunda guarda
- **THEN** lee que alguien lo ha cambiado, y lo que ha escrito sigue ahí

### Requirement: Corregir el correo

El correo de una que se ha añadido se debe (MUST) poder cambiar mientras nadie haya entrado con él, y avisar a la dirección nueva. El enlace que se hubiera enviado a la anterior no debe (MUST NOT) abrir nada desde entonces.

#### Scenario: Estaba mal escrito

- **GIVEN** un aviso que no ha llegado porque esa dirección no existe
- **WHEN** se pone la buena y se guarda
- **THEN** sale otro aviso, con otro enlace

#### Scenario: Ya es de alguien

- **GIVEN** una persona que ya ha entrado y tiene la suya
- **WHEN** alguien la va a cambiar
- **THEN** ve su correo, pero no lo puede cambiar

### Requirement: Avisar más tarde

Quien puede cambiar el formulario debe (MUST) poder avisar después a quienes no se avisó, a todas a la vez o a una sola, y volver a avisar a una con el mismo enlace. Cuentan en el máximo del día. Mientras un aviso está saliendo no se debe (MUST NOT) enviar otro a esa persona.

#### Scenario: Repasarlo antes

- **GIVEN** una hoja que se guardó sin avisar
- **WHEN** al día siguiente se envían los avisos
- **THEN** cada persona recibe el suyo, y el botón desaparece

#### Scenario: Dice que no le ha llegado

- **GIVEN** una persona a la que ya se avisó
- **WHEN** se le avisa otra vez
- **THEN** recibe otro correo con el mismo enlace

### Requirement: Los avisos que no se pudieron enviar

Quien puede cambiar el formulario debe (MUST) poder intentarlo otra vez con todos los que fallaron, o descartarlos para que no salgan más.

#### Scenario: El buzón estaba lleno

- **GIVEN** un aviso que no se pudo enviar porque el buzón estaba lleno
- **WHEN** se vuelve a intentar y ya hay sitio
- **THEN** la persona lo recibe, y deja de salir encima de la tabla

#### Scenario: Ya se lo ha dicho alguien

- **GIVEN** una persona a la que no se pudo avisar y a la que se ha llamado por teléfono
- **WHEN** se descarta
- **THEN** ya no sale entre las que no se ha podido avisar

### Requirement: Una plantilla para dar certificados

Entre las plantillas debe (MUST) haber una para dar los certificados de un curso, con sus preguntas y su documento. El formulario que se crea con ella no debe (MUST NOT) poder responderlo nadie, sin tener que elegirlo en los ajustes. Antes de usarla se debe (MUST) leer el certificado con los datos de una persona inventada.

#### Scenario: Con la plantilla

- **GIVEN** una persona que puede crear formularios
- **WHEN** usa «Certificado de un curso» y lo publica
- **THEN** pone que lo rellena la unidad, y puede añadir a cada persona

#### Scenario: Sin documento de identidad

- **GIVEN** un certificado de una persona de la que no se ha escrito el documento de identidad, y que no ha superado el curso
- **WHEN** esa persona lo lee
- **THEN** pone que ha asistido, y no queda ningún hueco ni dice si lo ha superado

### Requirement: La copia de uno que no responde nadie

La copia de un formulario que no responde nadie debe (MUST) ser también así, se haga de uno propio, de una colección o con un enlace de plantilla.

#### Scenario: Una copia para otro curso

- **GIVEN** un formulario que rellena la unidad
- **WHEN** alguien crea otro con una copia
- **THEN** en los ajustes de la copia pone que lo rellena la unidad
- **AND** no tiene ningún otro ajuste del primero

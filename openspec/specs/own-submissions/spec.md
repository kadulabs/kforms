# own-submissions Specification

## Purpose

Volver a encontrar y a leer lo que cada persona ha enviado con su cuenta, y cambiarlo si el formulario lo permite.

## Requirements

### Requirement: Ver lo que se ha enviado

Quien ha respondido con su cuenta debe (MUST) poder ver todos sus envíos, del último al primero, con el formulario, el número y la fecha, y abrir cada uno para leer
e imprimir lo que respondió.

#### Scenario: Otro día

- **GIVEN** alguien que respondió ayer dos formularios con su cuenta
- **WHEN** entra en **Mis envíos**
- **THEN** ve los dos, el último arriba, y puede leer lo que respondió en cada uno

#### Scenario: El formulario ha cambiado

- **GIVEN** un envío de una versión anterior de un formulario, que ahora está cerrado
- **WHEN** quien lo envió lo abre
- **THEN** lee las preguntas como estaban, con sus respuestas

#### Scenario: Todavía no hay ninguno

- **WHEN** alguien que no ha enviado nada entra en **Mis envíos**
- **THEN** lee qué habrá ahí

### Requirement: Un envío es de quien lo envía

Nadie más debe (MUST NOT) poder ver los envíos de una persona por este camino, ni saber si un número existe.

#### Scenario: El número de otra persona

- **WHEN** alguien abre la dirección del envío de otra persona
- **THEN** ve lo mismo que con un número que no existe

#### Scenario: Sin haber entrado

- **WHEN** alguien abre la dirección de su envío sin haber entrado
- **THEN** va a entrar, y después llega a ese envío

### Requirement: Lo anónimo no está

Una respuesta anónima no debe (MUST NOT) salir en **Mis envíos**, y la página debe (MUST) decirlo.

#### Scenario: Una encuesta anónima

- **GIVEN** alguien que ha respondido de forma anónima después de entrar
- **WHEN** abre **Mis envíos**
- **THEN** esa respuesta no está, y lee por qué

### Requirement: Cambiar lo que se ha enviado

Si el formulario lo permite, quien envió una respuesta con su cuenta debe (MUST) poder cambiarla mientras el formulario reciba respuestas, a partir de lo que
había respondido y con el mismo número.

#### Scenario: Una errata

- **GIVEN** un formulario abierto que permite cambiar lo enviado
- **WHEN** quien respondió ayer abre su envío, pulsa **Cambiar**, corrige una pregunta y envía
- **THEN** su envío tiene lo corregido y todo lo demás, con el número de ayer y la fecha del cambio

#### Scenario: Se deja a medias

- **WHEN** alguien empieza a cambiar su envío y cierra la página
- **THEN** sigue valiendo lo que había enviado
- **AND** al volver a cambiarlo en ese navegador, sigue donde estaba

#### Scenario: El formulario tiene otra versión

- **GIVEN** un formulario que ha cambiado desde que alguien respondió
- **WHEN** esa persona cambia su envío
- **THEN** ve las preguntas de ahora, con lo que ya había respondido en las que siguen, y lee que el formulario ha cambiado

#### Scenario: Se repite el envío

- **WHEN** llega dos veces el mismo cambio, porque falló la conexión
- **THEN** se guarda una vez, y se avisa una vez

### Requirement: Cuándo se puede cambiar un envío

Un envío no se debe (MUST NOT) poder cambiar si el formulario no lo permite, si no recibe respuestas o si la persona ya no puede responderlo. En **Mis envíos** se
debe (MUST) leer si se puede y, si hay una fecha, hasta cuándo.

#### Scenario: Con fecha de cierre

- **GIVEN** un formulario que se cierra el 29 de enero a las 14:00 y permite cambiar lo enviado
- **WHEN** quien respondió abre **Mis envíos**
- **THEN** lee que se puede cambiar hasta esa fecha

#### Scenario: Se cierra mientras se cambia

- **WHEN** alguien envía un cambio después del cierre
- **THEN** no se guarda, vale lo que había enviado antes, y se le dice

### Requirement: Con tiempo máximo no se cambia

Un envío de un formulario con tiempo máximo no se debe (MUST NOT) poder cambiar, y quien lo configura debe (MUST) leer por qué.

#### Scenario: Se pone un tiempo máximo

- **GIVEN** un formulario que permite cambiar lo enviado
- **WHEN** quien lo creó pone un tiempo máximo
- **THEN** la opción de cambiar lo enviado deja de estar marcada, y dice que con tiempo máximo no se puede

### Requirement: Leer un envío en su idioma

Un envío propio se debe (MUST) leer en el idioma en que se respondió, y al cambiarlo se debe (MUST) empezar en ese mismo idioma, si la persona no ha elegido otro después.

#### Scenario: Respondido en catalán

- **GIVEN** alguien que respondió en catalán con su cuenta
- **WHEN** abre ese envío otro día
- **THEN** lee en catalán las preguntas, las opciones que eligió y la fecha

### Requirement: La nota en Mis envíos

En un cuestionario, quien vuelve a leer lo que envió debe (MUST) ver lo que se pueda saber de su nota en ese momento. En la lista debe (MUST) leer si ya está, si falta corregir una parte o si todavía no se ha publicado. Publicada, debe (MUST) leer también los comentarios, sin el nombre de quien ha corregido.

#### Scenario: Quien lo creó ha cambiado de idea

- **GIVEN** alguien que vio su nota al enviar
- **WHEN** quien creó el cuestionario elige que no se vea nada, y esa persona abre su envío
- **THEN** lee lo que respondió, sin la nota

#### Scenario: Ya está corregido

- **GIVEN** alguien que respondió un cuestionario con una pregunta que corrige una persona
- **WHEN** se publica su nota y abre **Mis envíos**
- **THEN** lee que ya está, y al abrirlo ve sus puntos y lo que le han comentado

### Requirement: Si se ve la nota no se cambia

Lo enviado en un cuestionario no se debe (MUST NOT) poder cambiar si la nota se ve al enviar, ni después de publicarla, aunque se vuelva a ocultar.

#### Scenario: Ha visto qué ha fallado

- **GIVEN** un cuestionario que permitía cambiar lo enviado, y en el que ahora se ve la nota
- **WHEN** alguien abre su envío
- **THEN** no puede cambiarlo, y en los ajustes se lee por qué

#### Scenario: Se oculta después de haberla publicado

- **GIVEN** un cuestionario que permite cambiar lo enviado hasta que se publiquen las notas
- **WHEN** se publica la nota de alguien y se vuelve a ocultar
- **THEN** esa persona ya no puede cambiar lo que envió

### Requirement: Leer la nota con un enlace

Quien respondió un cuestionario sin que se sepa quién es debe (MUST) poder leer su nota publicada, con los comentarios y lo que respondió, abriendo el enlace que recibe por correo, sin entrar con ninguna cuenta. El enlace sólo debe (MUST) abrir ese envío, y nada si la nota no está publicada. Debe (MUST) leer que quien tenga el enlace puede leerla.

#### Scenario: Un curso abierto

- **GIVEN** alguien que respondió sin cuenta y escribió su correo
- **WHEN** se publica su nota y abre el enlace que le llega
- **THEN** lee sus puntos y sus comentarios, sin que nadie le pida entrar

#### Scenario: La han ocultado

- **GIVEN** alguien que tiene el enlace de su nota
- **WHEN** quien la publicó la oculta y esa persona lo abre
- **THEN** lee que no se puede ver ahora, y no lee nada de lo que respondió

### Requirement: Cambiar lo enviado cuando ha pasado el plazo

Al cambiar lo que se envió, un límite que depende del día debe (MUST) contar desde el día en que se envió por primera vez.

#### Scenario: Corregir un teléfono

- **GIVEN** una solicitud que se envió con 15 días de antelación, y han pasado diez
- **WHEN** su persona cambia el teléfono y no toca la fecha
- **THEN** se guarda

### Requirement: Mis envíos en el idioma de cada persona

«Mis envíos» se debe (MUST) leer en el mismo idioma que la página de inicio, y se debe (MUST) poder cambiar allí. El título de cada formulario debe (MUST) estar en el idioma en que se respondió.

#### Scenario: La lista en inglés

- **GIVEN** alguien que ha respondido en inglés un formulario traducido
- **WHEN** abre «Mis envíos» con el navegador en inglés
- **THEN** los títulos de las columnas, las fechas y el nombre del formulario están en inglés

#### Scenario: También gestiona formularios

- **GIVEN** esa misma persona, que también crea formularios
- **WHEN** pasa de «Mis envíos» a «Mis formularios»
- **THEN** la página está en castellano

### Requirement: En qué está una solicitud

Quien envió una solicitud con su cuenta debe (MUST) ver en «Mis envíos» en qué está. Al abrirla debe (MUST) leer qué quiere decir, desde cuándo, los estados en que estuvo, lo que se le ha dicho y el contacto, en su idioma. No debe (MUST NOT) saber quién la ha revisado, ni que hay comentarios que no lee.

#### Scenario: Le han dicho que no

- **GIVEN** una solicitud denegada
- **WHEN** quien la envió la abre
- **THEN** lee que está denegada y por qué, y a quién puede preguntar

#### Scenario: Un comentario interno

- **GIVEN** una solicitud aceptada con un comentario que es sólo para quien ve las respuestas
- **WHEN** quien la envió la abre
- **THEN** lee que está aceptada, y nada del comentario

### Requirement: Lo que se está revisando no cambia

Si se puede cambiar lo enviado, en una solicitud se debe (MUST) poder sólo mientras nadie la haya empezado a revisar ni haya corregido nada de ella. Después debe (MUST) decir que ya no se puede, salvo que se haya pedido que se corrija.

#### Scenario: La empiezan a revisar mientras la cambia

- **GIVEN** alguien que está cambiando una solicitud recibida
- **WHEN** la ponen en revisión, y después pulsa «Enviar»
- **THEN** no cambia nada, y lee que ya no se puede cambiar

### Requirement: Seguir una solicitud con un enlace

Quien envía una solicitud sin que se guarde su nombre debe (MUST) recibir al terminar un enlace para ver en qué está, sin entrar con ninguna cuenta. Debe (MUST) leer que quien lo tenga puede ver lo que ha respondido, y que no vuelve a salir. El enlace sólo debe (MUST) abrir esa solicitud, y nada si el formulario se ha eliminado o ya no es una solicitud.

#### Scenario: Alguien de fuera de la universidad

- **GIVEN** alguien que envía una solicitud sin cuenta y copia el enlace
- **WHEN** la aceptan y abre el enlace
- **THEN** lee que está aceptada y el comentario, si es para quien la envió

#### Scenario: Un ordenador de varias personas

- **GIVEN** alguien que envía una solicitud sin cuenta en una biblioteca y se va
- **WHEN** otra persona vuelve atrás en el navegador
- **THEN** no encuentra el enlace

#### Scenario: Un trámite anónimo

- **GIVEN** una solicitud con respuestas anónimas
- **WHEN** alguien la envía
- **THEN** tiene su enlace, y quien la revisa no sabe de quién es

### Requirement: Corregir una solicitud

Quien envió una solicitud que hay que corregir debe (MUST) poder hacerlo una vez, hasta el último día, con su cuenta o con su enlace, aunque el formulario esté cerrado. Debe (MUST) leer en su idioma qué hay que corregir junto a cada pregunta, y tener las preguntas que respondió. Puede cambiar también lo demás, y explicar lo que no puede corregir.

#### Scenario: Con el enlace

- **GIVEN** alguien sin cuenta a quien se le ha pedido una factura
- **WHEN** abre su enlace, la adjunta y envía
- **THEN** su solicitud tiene el mismo número y vuelve a estar en revisión

#### Scenario: No la tiene

- **GIVEN** alguien a quien se le pide un documento que no existe
- **WHEN** no cambia nada, explica por qué y envía
- **THEN** la solicitud vuelve a estar en revisión con su explicación

#### Scenario: Ni cambia nada ni explica nada

- **WHEN** alguien envía la solicitud tal como estaba
- **THEN** no se envía, y lee qué puede hacer

#### Scenario: El formulario tiene ahora otras preguntas

- **GIVEN** un formulario que se ha publicado otra vez después de enviar la solicitud
- **WHEN** quien la envió la corrige
- **THEN** ve las preguntas que respondió, y no las nuevas

### Requirement: Retirar una solicitud

Quien envió una solicitud debe (MUST) poder retirarla mientras no esté aceptada ni denegada, con su cuenta o con su enlace, aunque el formulario esté cerrado, si sus ajustes lo permiten. Antes debe (MUST) leer que lo que respondió no se borra. Puede explicar por qué. Después no la puede cambiar ni corregir.

#### Scenario: Ya no necesita la sala

- **GIVEN** una solicitud recibida
- **WHEN** quien la envió la retira y explica por qué
- **THEN** lee que está retirada, y quien la revisa lee lo que explica

#### Scenario: La acaban de aceptar

- **GIVEN** alguien que va a retirar una solicitud
- **WHEN** la aceptan antes de que lo confirme
- **THEN** no se retira, y lee que está aceptada

#### Scenario: El formulario no lo permite

- **GIVEN** una solicitud cuyos ajustes no dejan retirarla
- **WHEN** quien la envió la abre
- **THEN** no se le ofrece, y ve a quién escribir

### Requirement: Leer cómo se llama el estado de una solicitud

Quien envió una solicitud cuyo formulario tiene estados propios debe (MUST) leer el nombre de aquel en el que está y lo que significa, en el idioma en que respondió si están traducidos. Si no dice qué significa, no debe (MUST NOT) leer lo que significa el de siempre.

#### Scenario: La envió en inglés

- **GIVEN** un estado «Concedida en parte», traducido al inglés como «Partly granted»
- **WHEN** quien envió la suya en inglés la abre en «Mis envíos»
- **THEN** lee «Partly granted»

### Requirement: Leer lo que añade quien la recibió

Quien envió algo debe (MUST) leer, en «Mis envíos» o con su enlace, lo que la unidad ha respondido en las preguntas que son para esa persona, en el idioma en que respondió si están traducidas. De las demás no debe (MUST NOT) recibir nada, ni saber que existen.

#### Scenario: Cuánto le conceden

- **GIVEN** una ayuda en la que la unidad ha puesto el importe, que es para quien la pidió, y un informe, que no lo es
- **WHEN** quien la pidió la abre en «Mis envíos»
- **THEN** lee el importe, y nada dice que haya un informe

#### Scenario: Todavía no hay nada

- **GIVEN** una ayuda en la que la unidad no ha rellenado nada
- **WHEN** quien la pidió la abre
- **THEN** la lee como siempre, sin ningún hueco

### Requirement: No leer una propuesta como si estuviera decidida

Si una respuesta de la unidad es para algunos estados, quien envió la solicitud sólo la debe (MUST) leer mientras está en uno de ellos.

#### Scenario: Todavía se está revisando

- **GIVEN** una ayuda en revisión, con un importe ya apuntado que es para cuando se acepte
- **WHEN** la abre quien la pidió
- **THEN** no lee ningún importe

#### Scenario: Ya está concedida

- **GIVEN** la misma ayuda
- **WHEN** la aceptan
- **THEN** quien la pidió lee el importe

### Requirement: Saber que han corregido lo enviado

Cuando quien revisa una solicitud corrige algo, quien la envió debe (MUST) leer al abrirla qué ponía antes, qué pone ahora y por qué, en el idioma en que respondió. No debe (MUST NOT) leer quién lo ha hecho.

#### Scenario: Le corrigen las noches

- **GIVEN** una solicitud en la que se han cambiado 12 noches por 2
- **WHEN** quien la envió la abre, con su cuenta o con su enlace
- **THEN** lee que la ha corregido quien la revisa, las dos cantidades y el motivo

### Requirement: Repetir un envío

Desde un envío propio se debe (MUST) poder empezar otro con las mismas respuestas, si su formulario lo admite. Quien responde debe (MUST) saber cuántas de cada página son las de la otra vez, y poder cambiarlas o empezar en blanco. El envío de antes no debe (MUST NOT) cambiar.

#### Scenario: El préstamo de cada mes

- **GIVEN** alguien que pidió material el mes pasado
- **WHEN** abre ese envío, pulsa **Hacer otra parecida**, cambia la fecha y envía
- **THEN** hay un envío nuevo con su número, y el de antes está como estaba

#### Scenario: Tenía otra a medias

- **GIVEN** alguien que empezó a rellenar ese formulario y no lo ha enviado
- **WHEN** pulsa **Hacer otra parecida**
- **THEN** se le pregunta antes, y si no quiere encuentra la suya como la dejó

#### Scenario: Prefiere empezar en blanco

- **WHEN** alguien que ha empezado con una copia pide borrar lo que ha escrito, y lo confirma
- **THEN** el formulario está en blanco

### Requirement: Lo que no se repite

Al repetir un envío no se deben (MUST NOT) copiar sus ficheros, lo que se aceptó ni lo que el formulario ya no admite.

#### Scenario: Las bases

- **GIVEN** un envío con un fichero, en el que se aceptaron unas bases
- **WHEN** quien lo envió hace otro parecido
- **THEN** tiene que adjuntar un fichero y aceptar las bases, y lo demás está respondido

### Requirement: Cuándo se puede repetir

No se debe (MUST NOT) ofrecer repetir un envío si no se podría enviar otro, si cada respuesta tiene un tiempo máximo ni si es un cuestionario.

#### Scenario: Sólo una por persona

- **GIVEN** un formulario que admite una respuesta por persona
- **WHEN** alguien abre la suya
- **THEN** la lee, y no se le ofrece hacer otra

#### Scenario: Ha terminado el plazo

- **GIVEN** un envío de un formulario que se ha cerrado
- **WHEN** quien lo envió lo abre
- **THEN** lo lee, y no se le ofrece hacer otro

### Requirement: Descargar lo propio

Quien ha enviado algo con su cuenta debe (MUST) poder descargar todos sus envíos juntos, con lo mismo que lee en la página de cada uno: en una hoja de cálculo, en datos para programas y, si adjuntó ficheros, también esos ficheros. No debe (MUST NOT) llevar nada de otra persona ni lo que la unidad se guarda para sí.

#### Scenario: Los viajes del año

- **GIVEN** alguien que ha enviado seis hojas de gastos y una reserva
- **WHEN** descarga la hoja de cálculo
- **THEN** tiene la lista de los siete envíos, una hoja por cada formulario y otra con las filas de los gastos, que se pueden sumar

#### Scenario: Las preguntas eran otras

- **GIVEN** dos envíos del mismo formulario, que cambió entre uno y otro
- **WHEN** quien los envió los descarga
- **THEN** están en la misma hoja, y cada uno con lo que respondió

#### Scenario: Los papeles que adjuntó

- **GIVEN** alguien que adjuntó un documento en un envío
- **WHEN** descarga los ficheros
- **THEN** ese documento está en una carpeta con el número del envío y el nombre del formulario

#### Scenario: En su idioma

- **WHEN** alguien que lee la página en gallego descarga sus envíos
- **THEN** los títulos están en gallego, y también las preguntas de los formularios que lo tienen

### Requirement: El enlace de una solicitud que se ha juntado

Quien abre el enlace de una solicitud que se ha juntado con otra debe (MUST) leer que ahora es una sola, y con qué número. Sólo debe (MUST) poder abrir la otra desde ahí si es de la misma persona.

#### Scenario: Son de la misma persona

- **GIVEN** dos solicitudes de la misma dirección que se han juntado
- **WHEN** abre el enlace de la que ya no está
- **THEN** lee el número de la otra, y la puede abrir

#### Scenario: Son de dos personas

- **GIVEN** dos solicitudes de direcciones distintas que se han juntado
- **WHEN** alguien abre el enlace de la que ya no está
- **THEN** lee el número de la otra, y no cómo abrirla

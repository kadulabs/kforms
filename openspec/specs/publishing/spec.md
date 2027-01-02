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

Publicar debe (MUST) crear una versión con lo que se lee en la página de publicar, aunque otra persona siga cambiando el borrador. Lo que pregunta esa versión no debe (MUST NOT) cambiar nunca. Desde ese momento, quien abre la dirección ve esa versión. Después se debe (MUST) poder copiar la dirección.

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
- **WHEN** otra persona cambia el borrador y se pulsa «Publicar»
- **THEN** se publica lo que se leía, y la página dice que hay algo más sin publicar

#### Scenario: Publicado en otra ventana

- **GIVEN** la página de publicar abierta
- **WHEN** otra persona publica antes, y se pulsa «Publicar»
- **THEN** no se publica otra vez, y se enseña cómo está ahora

#### Scenario: Sin cambios

- **GIVEN** un borrador que dice lo mismo que lo publicado
- **WHEN** alguien abre «Publicar»
- **THEN** la página lo dice, y no hay nada que publicar

#### Scenario: Cambia cuál es la correcta

- **GIVEN** un cuestionario publicado en el que se da por buena otra respuesta
- **WHEN** se mira qué se preguntó a quien ya había respondido
- **THEN** es lo mismo que se publicó, y se conserva cuáles eran entonces las respuestas correctas

### Requirement: Qué cambia

Si ya había una versión, antes de publicar otra se debe (MUST) decir qué preguntas son nuevas, cuáles cambian y cuáles se quitan, quién lo ha hecho si han sido varias personas, y qué pasa con las respuestas que ya hay. Esas respuestas no se deben (MUST NOT) modificar.

#### Scenario: Una pregunta que se quita

- **GIVEN** un formulario con tres respuestas
- **WHEN** alguien quita una pregunta y abre «Publicar»
- **THEN** ve que se quita, y que lo ya respondido se conserva

#### Scenario: Otro texto

- **WHEN** alguien cambia el texto de una pregunta y abre «Publicar»
- **THEN** ve el texto nuevo y el que tenía

#### Scenario: Entre dos personas

- **GIVEN** un formulario publicado, y dos personas que han cambiado una pregunta cada una
- **WHEN** una de ellas abre «Publicar»
- **THEN** junto a cada cambio pone quién lo ha hecho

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

### Requirement: Abrir y cerrar en una fecha

Quien creó un formulario debe (MUST) poder decir en qué fecha y a qué hora empieza a recibir respuestas, y cuándo deja de recibirlas. Debe (MUST) pasar a esa hora sin
que nadie haga nada. Lo que no tenga fecha se debe (MUST) poder hacer en cualquier momento, y abrirlo o cerrarlo a mano debe (MUST) valer también si hay una fecha.

#### Scenario: Llega la hora de cerrar

- **GIVEN** un formulario que recibe respuestas hasta las 14:00
- **WHEN** son las 14:00
- **THEN** ya no admite ninguna respuesta, y en **Mis formularios** está cerrado

#### Scenario: Se publica antes de la fecha

- **GIVEN** un formulario que se abre el lunes
- **WHEN** quien lo creó lo publica el viernes
- **THEN** está programado: no está en la página de inicio, y nadie puede responderlo hasta el lunes

#### Scenario: Abrirlo antes de tiempo

- **GIVEN** un formulario programado
- **WHEN** quien lo creó pulsa «Empezar a recibir respuestas»
- **THEN** se puede responder desde ese momento, y su fecha de apertura desaparece

#### Scenario: Volver a abrirlo después del plazo

- **GIVEN** un formulario que se cerró en su fecha
- **WHEN** quien lo creó pulsa «Volver a recibir respuestas»
- **THEN** se puede responder, y la fecha que ya había pasado desaparece

#### Scenario: Unas fechas al revés

- **WHEN** quien lo creó escribe una fecha de cierre anterior a la de apertura
- **THEN** no se guarda, y se le dice por qué

### Requirement: Un mensaje para cuando está cerrado

Quien creó un formulario debe (MUST) poder escribir lo que lee quien llega cuando está cerrado.

#### Scenario: Con mensaje

- **GIVEN** un formulario cerrado, con el mensaje «La próxima convocatoria será en septiembre»
- **WHEN** alguien abre su dirección
- **THEN** lee que ya no recibe respuestas, y ese mensaje

### Requirement: Condiciones y saltos sin sentido

No se debe (MUST NOT) poder publicar un formulario con una condición o un salto que no se puede cumplir, y se debe (MUST) decir cuál es y llevar a él.

#### Scenario: Mueve la pregunta de la que depende otra

- **GIVEN** una pregunta que depende de la anterior
- **WHEN** alguien las cambia de orden y va a publicar
- **THEN** lee que depende de una pregunta que está después, y no puede publicar

### Requirement: Pedir ficheros donde no se pueden adjuntar

En una instalación de producción sin antivirus no se debe (MUST NOT) poder publicar un formulario que pida ficheros, y se debe (MUST) decir por qué.

#### Scenario: Falta el antivirus

- **GIVEN** una instalación de producción con `ANTIVIRUS=no`
- **WHEN** alguien va a publicar un formulario con una pregunta de fichero
- **THEN** lee que ahí no se pueden adjuntar, con el enlace a la pregunta, y no puede publicar

### Requirement: Un idioma a medias no impide publicar

Si a un idioma que se ofrece le faltan textos, o tiene alguno antiguo, la página de publicar lo debe (MUST) decir y llevar a él. Se debe (MUST) poder publicar igual.

#### Scenario: Faltan ocho textos

- **GIVEN** un formulario que se ofrece en inglés y al que le faltan ocho textos
- **WHEN** alguien va a publicarlo
- **THEN** pone que faltan ocho, y que saldrán en el idioma original
- **AND** lo puede publicar sin tocarlos

### Requirement: Los mensajes de los ajustes, en los idiomas del formulario

Quien creó un formulario debe (MUST) poder escribir en cada uno de sus idiomas el mensaje al terminar y el de cuando está cerrado. Deben (MUST) valer desde que se escriben, sin publicar otra versión. Lo que está en un idioma
que no se ofrece no se debe (MUST NOT) enviar a quien responde.

#### Scenario: Cerrado, para quien lee en inglés

- **GIVEN** un formulario cerrado, que se ofrece en inglés, con el mensaje «Hasta septiembre» y su traducción «See you in September»
- **WHEN** alguien que lo lee en inglés abre su dirección
- **THEN** lee «See you in September»

#### Scenario: Sin nada que traducir

- **GIVEN** un formulario en varios idiomas, sin mensaje al terminar
- **WHEN** quien lo creó abre sus ajustes
- **THEN** no ve ningún campo para traducirlo, hasta que lo escribe

#### Scenario: Se borra el original

- **GIVEN** un mensaje en castellano y en inglés
- **WHEN** quien creó el formulario borra el de castellano
- **THEN** nadie lee ninguno de los dos

### Requirement: Lo que ha quedado entre corchetes

Si en los textos del formulario queda algo entre corchetes que empieza por una letra, la página de publicar lo debe (MUST) decir, con su sitio y un enlace a él. Se debe (MUST) poder publicar igual. No cuentan las fórmulas ni
lo que se oye en un vídeo.

#### Scenario: Falta poner el tema

- **GIVEN** un formulario creado con una plantilla, donde todavía pone «[tema]» en la descripción
- **WHEN** quien lo creó va a publicarlo
- **THEN** lee que queda algo entre corchetes, con el enlace a su sitio
- **AND** puede publicarlo así

### Requirement: Una pregunta que pide una contraseña

Antes de publicar se debe (MUST) decir qué preguntas parecen pedir una contraseña, una clave o un PIN, y llevar a cada una. Se debe (MUST) mirar el nombre de la pregunta y el de las filas de una tabla, no lo que se explica. No debe (MUST NOT) impedir publicar.

#### Scenario: Para ayudar con la cuenta

- **GIVEN** un borrador con la pregunta «Contraseña del campus virtual»
- **WHEN** quien lo creó abre «Publicar»
- **THEN** lee que nadie debería escribirla en un formulario, con un enlace a la pregunta
- **AND** lo puede publicar

#### Scenario: Se parece y no lo es

- **GIVEN** un borrador con la pregunta «Palabras clave» y una ayuda que dice «No escribas tu contraseña»
- **WHEN** quien lo creó abre «Publicar»
- **THEN** no lee ningún aviso

### Requirement: Un cuestionario a medias

Un cuestionario no debe (MUST NOT) poder publicarse si ninguna pregunta tiene puntos, o si nadie puede dar la respuesta correcta de una. La página de publicar debe (MUST) decir, sin impedirlo, a qué preguntas les falta la correcta, cuáles la tienen y no tienen puntos, y cuáles corregirá una persona.

#### Scenario: Ninguna pregunta tiene puntos

- **WHEN** alguien va a publicar un cuestionario recién convertido
- **THEN** no puede, y la lista de lo que hay que corregir lleva a «Cuestionario»

#### Scenario: La correcta no se puede dar

- **GIVEN** una pregunta de número con un máximo de 10
- **WHEN** su respuesta correcta es 12
- **THEN** no se puede publicar, y se dice en qué pregunta está el problema

#### Scenario: Falta la correcta de una

- **GIVEN** un cuestionario con una pregunta de una opción sin ninguna marcada como correcta
- **WHEN** alguien va a publicarlo
- **THEN** lee que esa pregunta la corregirá una persona, y puede publicar igual

### Requirement: Un formulario que pide datos y no dice para qué

Antes de publicar se debe (MUST) avisar si el formulario pide datos de quien responde y no dice para qué son o cuánto se guardan. Pide datos si una pregunta es de fichero o de un dato que se comprueba solo, como un correo o un teléfono, si se llama como un dato de una persona o si apunta la cuenta. Debe (MUST) llevar al sitio en el que se escribe. No debe (MUST NOT) impedir publicar.

#### Scenario: Una inscripción

- **GIVEN** un borrador con las preguntas «Nombre y apellidos» y «Teléfono», que no dice para qué son
- **WHEN** quien lo creó abre «Publicar»
- **THEN** lee que pide esos datos y qué falta por decir, con un enlace para escribirlo
- **AND** lo puede publicar

#### Scenario: Falta una de las dos cosas

- **GIVEN** ese borrador, que ya dice para qué son los datos
- **WHEN** quien lo creó abre «Publicar»
- **THEN** lee que falta cuánto tiempo se guardan

#### Scenario: Una encuesta anónima

- **GIVEN** un borrador anónimo que sólo pregunta una opinión y el «Nombre de la asignatura»
- **WHEN** quien lo creó abre «Publicar»
- **THEN** no lee ningún aviso sobre los datos

### Requirement: Publicar una solicitud

Al publicar una solicitud se debe (MUST) leer que lo es, y cómo ve quien la envía en qué está: en «Mis envíos» o, si se responde sin cuenta o es anónima, con un enlace que sale al enviarla. No se debe (MUST NOT) poder publicar un formulario que es a la vez una solicitud y un cuestionario.

#### Scenario: Se responde sin cuenta

- **GIVEN** una solicitud que puede responder cualquiera que tenga la dirección
- **WHEN** alguien la va a publicar
- **THEN** lee que al enviarla sale un enlace para ver en qué está

#### Scenario: Viene de un fichero

- **GIVEN** una definición en un fichero, con `quiz` y `request` a `true`
- **WHEN** alguien crea un formulario con ella y lo quiere publicar
- **THEN** no puede, y lee cuál de las dos cosas tiene que quitar

### Requirement: Publicar sólo la ayuda

Se debe (MUST) poder publicar la ayuda sin nada más de lo que se está cambiando, y el servidor debe (MUST) rechazar cualquier otra cosa. Cada respuesta debe (MUST) conservar con qué ayuda se rellenó. A quien está respondiendo no se le debe (MUST NOT) pedir que acepte o repase nada otra vez.

#### Scenario: Con algo a medias

- **GIVEN** un formulario publicado, y en el editor una pregunta con otro texto sin publicar
- **WHEN** se publica una ayuda nueva de esa pregunta
- **THEN** quien responde lee la ayuda nueva y la pregunta de siempre, y el editor tiene las dos cosas

#### Scenario: El editor ya decía otra cosa

- **GIVEN** una ayuda que alguien está cambiando en el editor
- **WHEN** se publica otra para el mismo sitio
- **THEN** la del editor se queda como estaba, y se dice

#### Scenario: Dos personas a la vez

- **GIVEN** dos personas que cambian la ayuda de la misma pregunta
- **WHEN** la segunda publica la suya
- **THEN** no se publica: ve la que ha puesto la otra, y decide si pone la suya

#### Scenario: Quien había aceptado un texto

- **GIVEN** alguien que ha aceptado un texto y no ha enviado el formulario
- **WHEN** se publica un cambio de la ayuda y lo vuelve a abrir
- **THEN** lo que aceptó sigue aceptado

#### Scenario: El texto que se acepta

- **GIVEN** alguien que ha aceptado unas bases y no ha enviado el formulario
- **WHEN** alguien cambia las bases
- **THEN** no cuenta como ayuda: hace falta publicar otra versión, y se le vuelven a pedir

### Requirement: Las versiones publicadas

Quien edita el formulario debe (MUST) poder ver todas sus versiones, desde la última, con quién publicó cada una, cuándo y qué cambió. Debe (MUST) poder abrir cualquiera como en la vista previa. Nadie más las debe (MUST NOT) ver.

#### Scenario: Qué cambió cada vez

- **GIVEN** un formulario publicado tres veces
- **WHEN** quien lo edita abre «Versiones»
- **THEN** ve las tres, cuál está en uso y qué cambió en cada una respecto a la de antes

#### Scenario: Cómo era

- **WHEN** quien lo edita pulsa «Ver» en una versión
- **THEN** la puede rellenar como se respondía, sin que se envíe ni se guarde nada

#### Scenario: Sin publicar

- **GIVEN** un borrador que nunca se ha publicado
- **WHEN** quien lo edita abre «Versiones»
- **THEN** la página dice que todavía no hay ninguna

### Requirement: Recuperar una versión

Se debe (MUST) poder poner en el editor lo que decía cualquier versión. No se debe (MUST NOT) publicar por ello. Si en el editor hay algo sin publicar que se perdería, se debe (MUST) preguntar antes. Se debe (MUST) poder deshacer.

#### Scenario: Volver atrás

- **GIVEN** un formulario publicado dos veces
- **WHEN** alguien recupera la primera versión
- **THEN** el editor tiene lo que decía, y quien responde sigue viendo la segunda hasta que se publique

#### Scenario: Con algo sin publicar

- **GIVEN** un formulario publicado y dos cambios sin publicar
- **WHEN** alguien pulsa «Recuperar» en una versión
- **THEN** la página dice que los dos cambios se pierden, y no hace nada hasta que se confirma

#### Scenario: Mientras otra persona lo cambia

- **GIVEN** la página «Versiones» abierta
- **WHEN** otra persona cambia el formulario y se pulsa «Recuperar»
- **THEN** no se recupera, la página dice por qué y lo de la otra persona se queda como está

### Requirement: Una nota sobre cada versión

Al publicar otra versión se debe (MUST) poder escribir una nota sobre ella. Sólo la deben (MUST) leer las personas que editan el formulario.

#### Scenario: Por qué se cambió

- **GIVEN** alguien que publica con la nota «Añadimos el turno de tarde»
- **WHEN** otra persona que edita el formulario abre «Versiones»
- **THEN** la lee junto a esa versión

### Requirement: Deshacer un cambio de la ayuda

De una versión que sólo cambió la ayuda se debe (MUST) leer qué decía cada texto antes y qué dice ahora. Se debe (MUST) poder deshacer y que quede publicado, sin tocar lo que se ha publicado después. Si esos textos se han vuelto a cambiar, no se debe (MUST NOT) poder.

#### Scenario: Días después

- **GIVEN** un cambio de la ayuda, y después otra versión con una pregunta nueva
- **WHEN** alguien deshace el cambio de la ayuda
- **THEN** quien responde lee la ayuda de antes y la pregunta nueva

#### Scenario: Se ha vuelto a cambiar

- **GIVEN** una ayuda que se ha cambiado dos veces
- **WHEN** alguien mira el primer cambio
- **THEN** pone que después se ha vuelto a cambiar, y sólo se puede deshacer el segundo

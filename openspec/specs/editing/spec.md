# editing Specification

## Purpose

El editor: cómo se crea un formulario y se cambian sus páginas, sus bloques y sus preguntas en el navegador, sin programar.

## Requirements

### Requirement: Crear un formulario

Quien puede crear formularios debe (MUST) poder crear uno en blanco con sólo un título, con una copia de otro que haya creado, o con la definición que hay en un
fichero. Nace como borrador y es suyo. En blanco tiene una página con un bloque sin preguntas. De una copia no se deben (MUST NOT) copiar las respuestas.
Nadie más debe (MUST NOT) poder crear uno, tampoco enviando la petición a mano.

#### Scenario: En blanco

- **GIVEN** una persona que puede crear formularios
- **WHEN** crea uno con el título «Solicitud de aulas»
- **THEN** llega al editor, con ese título y sin preguntas

#### Scenario: Con una copia

- **GIVEN** un formulario con dos páginas y respuestas
- **WHEN** quien lo creó crea otro con una copia de ese
- **THEN** llega al editor, con las dos páginas, otro título y otra dirección
- **AND** no tiene ninguna respuesta

#### Scenario: Con un fichero

- **GIVEN** la definición de un formulario, descargada de otra instalación
- **WHEN** alguien crea uno con ese fichero
- **THEN** llega al editor, con las mismas páginas y preguntas

#### Scenario: Con un fichero que no vale

- **WHEN** alguien elige un fichero que no es la definición de un formulario
- **THEN** se dice qué está mal, y no se crea nada

#### Scenario: Alguien que no puede

- **GIVEN** una persona que no está en el grupo que crea formularios
- **WHEN** abre la página para crear uno
- **THEN** se le dice que no puede
- **AND** el servidor rechaza la petición

### Requirement: Cambiar un formulario por partes

Quien puede editar un formulario debe (MUST) poder añadir, cambiar, duplicar, mover y eliminar sus páginas, sus bloques y sus preguntas. Con quien sólo se comparten las
respuestas no debe (MUST NOT) poder ver el borrador ni cambiarlo.

#### Scenario: Una pregunta después de otra

- **WHEN** alguien añade una pregunta de número después de la primera
- **THEN** queda en segundo lugar, elegida y lista para escribir su texto

#### Scenario: A otro bloque

- **WHEN** alguien pasa una pregunta a un bloque de otra página
- **THEN** queda al final de ese bloque, y el editor enseña su página

#### Scenario: Siempre hay una página

- **GIVEN** un formulario con una sola página
- **THEN** esa página no se puede eliminar

#### Scenario: Alguien con quien se ha compartido

- **WHEN** una persona que sólo puede ver las respuestas abre la dirección del editor
- **THEN** se le dice que no puede verlo

### Requirement: Cada pregunta se ve como la verá quien responde

El editor debe (MUST) enseñar cada pregunta igual que en el formulario, con su texto, su ayuda y su campo, y debe (MUST) cambiar mientras se escribe. Lo que
todavía no tiene texto se debe (MUST) distinguir.

#### Scenario: Se escribe la ayuda

- **WHEN** alguien escribe la ayuda de una pregunta
- **THEN** la ve en la página, donde la leerá quien responda

#### Scenario: Sin texto

- **WHEN** una pregunta todavía no tiene texto
- **THEN** en su sitio dice «Pregunta sin texto»

### Requirement: Identificadores nuevos

Lo que se añade o se duplica debe (MUST) recibir un identificador que no haya usado antes ninguna parte del formulario, tampoco una eliminada. Cambiar el
texto de algo, moverlo o cambiar sus propiedades no debe (MUST NOT) cambiar su identificador.

#### Scenario: Duplicar

- **WHEN** alguien duplica un bloque con dos preguntas
- **THEN** la copia tiene lo mismo, con identificadores distintos en el bloque y en las preguntas

### Requirement: Las propiedades de cada pregunta

De cada pregunta se debe (MUST) poder cambiar su texto, su ayuda, si es obligatoria y lo que añade su tipo. Un valor que no vale se debe (MUST) decir junto a
su campo, y no debe (MUST NOT) llegar al formulario.

#### Scenario: Un límite que no es un número

- **GIVEN** una pregunta de número con mínimo 1
- **WHEN** alguien escribe «doce» en el mínimo
- **THEN** se dice que tiene que ser un número
- **AND** el mínimo del formulario sigue siendo 1

#### Scenario: Pegar varias opciones

- **WHEN** alguien pega un texto de tres líneas en una opción
- **THEN** hay una opción por cada línea

### Requirement: El borrador se guarda solo

Todo lo que se cambia se debe (MUST) guardar sin pulsar nada, y se debe (MUST) decir si está guardado. Si no hay conexión, se debe (MUST) poder seguir: se guarda en el navegador y se junta al volver. No debe (MUST NOT) cambiar lo que ya se ha publicado.

#### Scenario: Cerrar y volver

- **GIVEN** alguien que ha añadido dos preguntas y ve «Guardado»
- **WHEN** cierra el navegador y vuelve a abrir el editor
- **THEN** encuentra las dos

#### Scenario: Sin conexión

- **GIVEN** alguien que edita y se queda sin conexión
- **WHEN** cambia una pregunta
- **THEN** la página dice desde cuándo no hay conexión, y que puede seguir
- **AND** al volver, se guarda sin que pulse nada

#### Scenario: Se cierra la página sin conexión

- **GIVEN** un cambio hecho sin conexión
- **WHEN** quien lo hizo cierra la página y otro día abre el editor en el mismo navegador
- **THEN** el cambio está, y se guarda

#### Scenario: La sesión ha terminado

- **WHEN** la sesión termina mientras alguien edita
- **THEN** la página se queda como está, y dice que hay que volver a entrar

#### Scenario: Ya estaba publicado

- **GIVEN** un formulario que recibe respuestas
- **WHEN** quien lo creó cambia una pregunta
- **THEN** quien lo abre para responder ve la pregunta de antes

### Requirement: Deshacer y rehacer

Cada cambio se debe (MUST) poder deshacer y rehacer, con un botón y con el teclado. Lo que se escribe seguido en un campo es un solo cambio. No se debe (MUST NOT) deshacer lo que ha cambiado otra persona.

#### Scenario: Eliminar por error

- **WHEN** alguien elimina un bloque y pulsa «Deshacer»
- **THEN** el bloque vuelve a su sitio, con todo lo que tenía

#### Scenario: Con lo de otra persona

- **GIVEN** alguien que ha cambiado el texto de una pregunta, y otra persona, su ayuda
- **WHEN** la primera pulsa «Deshacer»
- **THEN** la pregunta vuelve a decir lo de antes, y la ayuda nueva se queda

### Requirement: Juntar lo que se cambia a la vez

Lo que cambian dos personas, o una en dos ventanas, se debe (MUST) juntar sin preguntar, y a cada una le debe (MUST) llegar lo de la otra. Un cambio no se debe (MUST NOT) guardar encima de otro que no se ha visto. Lo que una persona ha cambiado no se debe (MUST NOT) perder porque otra lo elimine.

#### Scenario: Cambiado en otra ventana

- **GIVEN** el mismo formulario abierto en dos ventanas
- **WHEN** se cambia una pregunta en una y otra pregunta en la otra
- **THEN** en las dos están los dos cambios

#### Scenario: En la misma pregunta

- **GIVEN** dos personas con la misma pregunta abierta
- **WHEN** una cambia su texto y la otra, su ayuda
- **THEN** la pregunta se queda con las dos cosas

#### Scenario: Una la elimina y la otra la cambia

- **WHEN** alguien elimina una pregunta a la vez que otra persona le cambia el texto
- **THEN** la pregunta se queda, con el texto nuevo

### Requirement: Cambiar la dirección

La dirección de un formulario se debe (MUST) poder cambiar por otra que esté libre y que no sea reservada. Si no vale, se debe (MUST) decir por qué, y se
queda la que había.

#### Scenario: Ya la tiene otro

- **WHEN** alguien pide para su formulario una dirección que ya tiene otro
- **THEN** se le dice, y la suya no cambia

### Requirement: Editar con el teclado

Todo lo que hace el editor se debe (MUST) poder hacer sin ratón. Al añadir, mover o eliminar algo, el foco no se debe (MUST NOT) perder, y se debe (MUST)
decir a quien usa un lector de pantalla qué ha pasado.

#### Scenario: Eliminar una pregunta

- **WHEN** alguien elimina una pregunta con el teclado
- **THEN** el foco pasa a la siguiente

### Requirement: En una ventana estrecha

Donde no caben la página y las propiedades, el editor debe (MUST) decir que hace falta una pantalla más ancha.

#### Scenario: En un móvil

- **WHEN** alguien abre el editor en un móvil
- **THEN** lo dice, y se puede ir a las respuestas

### Requirement: Elegir el orden de las preguntas de un bloque

Quien edita un formulario debe (MUST) poder poner en orden aleatorio las preguntas de un bloque, y dejar algunas siempre en su sitio. En el editor las preguntas deben
(MUST) seguir en el orden en que se han escrito, y se debe (MUST) ver qué bloques cambian de orden.

#### Scenario: Un bloque en orden aleatorio

- **WHEN** alguien marca que las preguntas de un bloque salgan en orden aleatorio
- **THEN** en el centro sigue viéndolas como las ha escrito, y junto al título del bloque lee que salen en orden aleatorio

#### Scenario: Dejar una pregunta en su sitio

- **GIVEN** un bloque en orden aleatorio
- **WHEN** elige una de sus preguntas
- **THEN** la puede dejar siempre en su sitio
- **AND** en un bloque que no está en orden aleatorio no se le ofrece

### Requirement: Añadir las opciones que van al final

Quien edita una pregunta con opciones debe (MUST) poder añadir «Otro», «Todas las anteriores» y «Ninguna de las anteriores», y cambiar su texto. Las que se añadan después deben (MUST) quedar antes
que ellas.

#### Scenario: Añade una opción más

- **GIVEN** una pregunta con «Ninguna de las anteriores»
- **WHEN** alguien añade otra opción
- **THEN** queda delante de «Ninguna de las anteriores»

#### Scenario: Elige el orden aleatorio

- **WHEN** marca que las opciones salgan en orden aleatorio
- **THEN** en el editor las sigue viendo como las ha escrito

### Requirement: Elegir cómo se valora

En una pregunta de valoración se deben (MUST) poder elegir los niveles y el símbolo, y en una de valoración o de recomendación, el texto de cada extremo.

#### Scenario: Cambia el símbolo

- **WHEN** alguien elige corazones y cuatro niveles
- **THEN** ve en la pregunta cuatro corazones, como los verá quien responde

### Requirement: Escribir las filas de una escala

Quien edita una escala debe (MUST) poder añadir, cambiar, mover y quitar sus filas y sus opciones, y pegar una lista en cualquiera de las dos. Al crearla, debe (MUST) tener ya las
opciones más habituales.

#### Scenario: La crea

- **WHEN** alguien añade una escala por filas
- **THEN** ya tiene cinco opciones, de «Muy en desacuerdo» a «Muy de acuerdo», y sólo le falta escribir las filas

#### Scenario: Ya hay siete opciones

- **WHEN** alguien quiere añadir otra
- **THEN** no puede, y lee que siete son las que caben

### Requirement: Elegir si hay números y si se ven los pasos

En los datos del formulario se debe (MUST) poder elegir si las preguntas van numeradas y si los pasos se ocultan. Los números se deben (MUST) ver también en el editor.

#### Scenario: Mueve una pregunta

- **GIVEN** un formulario numerado
- **WHEN** alguien sube la segunda pregunta
- **THEN** pasa a ser la 1, y la que estaba delante, la 2

#### Scenario: Una sola página

- **WHEN** el formulario tiene una sola página
- **THEN** no se pueden ocultar los pasos, y se dice que no hay

### Requirement: Decir cuándo aparece algo

De cada pregunta, bloque y página se debe (MUST) poder elegir de qué preguntas anteriores depende y cuándo aparece, sin escribir una fórmula. En la página del editor se debe (MUST) ver todo, con su condición entera encima.

#### Scenario: Sólo si alguien se queda a comer

- **GIVEN** una pregunta de sí o no
- **WHEN** alguien elige la siguiente, marca «Aparece sólo si…» y marca «Sí»
- **THEN** la ve en la página con esa condición encima

#### Scenario: No hay de qué depender

- **WHEN** antes no hay ninguna pregunta
- **THEN** la casilla no se puede marcar, y se dice por qué

#### Scenario: Borra la opción de la que dependía

- **GIVEN** una pregunta que aparece con dos opciones
- **WHEN** alguien borra una de ellas
- **THEN** la pregunta aparece sólo con la otra

#### Scenario: Dos condiciones

- **GIVEN** una pregunta que aparece si el viaje cuesta 300 € o más
- **WHEN** alguien añade otra condición, que se vaya en avión
- **THEN** encima de la pregunta se leen las dos, unidas por «y»

### Requirement: Decir a dónde se va

De cada página se debe (MUST) poder elegir a dónde se va al acabarla, y de una de sus preguntas, a dónde se va con cada respuesta. Sólo se deben (MUST) ofrecer las páginas de después y terminar.

#### Scenario: Ya lo decide otra

- **GIVEN** una página con una pregunta que decide a dónde se va
- **WHEN** alguien elige otra pregunta de esa página
- **THEN** no puede poner saltos en ella, y se dice cuál lo decide

### Requirement: Decir qué ficheros se piden

Al crear una pregunta de fichero se debe (MUST) poder decir cuántos, de qué tipo y cuánto puede ocupar cada uno, y ver al momento cómo se le explica a quien responde. No se debe (MUST NOT) ofrecer un
tamaño mayor que el de la instalación.

#### Scenario: Pide cinco imágenes

- **GIVEN** una pregunta de fichero recién creada
- **WHEN** alguien elige cinco y deja marcadas sólo las imágenes
- **THEN** en la página se lee «Hasta 5 imágenes, de 10 MB como máximo cada una.»

#### Scenario: Marca «Cualquiera»

- **GIVEN** una pregunta que admite PDF e imágenes
- **WHEN** alguien marca **Cualquiera**
- **THEN** se quitan las demás marcas

### Requirement: Poner una imagen

Quien edita debe (MUST) poder poner, cambiar y quitar la imagen de un bloque, de una pregunta y de cada opción, elegir en las dos primeras si va pequeña o a lo ancho, y escribir lo que se ve en ella.
Una foto no debe (MUST NOT) llevar los datos ocultos de dónde y con qué se hizo.

#### Scenario: Una foto de un móvil

- **GIVEN** una foto grande, que dice dónde se hizo
- **WHEN** quien edita la pone en una pregunta
- **THEN** se ve en la página, derecha, y se le pide que escriba lo que se ve
- **AND** la que se guarda es más pequeña y no dice dónde se hizo

#### Scenario: En las opciones

- **GIVEN** una pregunta con tres opciones
- **WHEN** quien edita pone una imagen en la primera
- **THEN** las tres se ven como imágenes, y a las otras dos se les guarda el sitio

#### Scenario: Otra cosa

- **WHEN** quien edita elige un fichero que no es un JPG, un PNG ni un WebP
- **THEN** se le dice cuáles valen, y lo que había sigue igual

#### Scenario: Se quita y se deshace

- **GIVEN** una pregunta con una imagen
- **WHEN** quien edita la quita y pulsa deshacer
- **THEN** la imagen vuelve, con su texto

### Requirement: Una imagen que ya no hace falta

Una imagen que no está en ningún borrador ni en ninguna versión publicada debe (MUST) borrarse a los siete días. Una de una versión anterior no se debe (MUST NOT) borrar.

#### Scenario: Se quitó hace ocho días

- **GIVEN** una imagen que se quitó de un borrador hace ocho días, y otra que está en una versión publicada que ya no es la última
- **WHEN** pasa el tiempo
- **THEN** la primera ya no existe, y la segunda sí

### Requirement: Poner un vídeo

Quien edita debe (MUST) poder poner y quitar el vídeo de un bloque y de una pregunta con su dirección, y leer mientras la escribe si se verá en el formulario o en otra pestaña.

#### Scenario: Uno de YouTube

- **GIVEN** la dirección de un vídeo, copiada de su página de YouTube
- **WHEN** quien edita la pega en un bloque
- **THEN** lee que se ve en el formulario, y en la página sale el vídeo con su título

#### Scenario: Uno de la web de vídeos de la universidad

- **GIVEN** la dirección de una página con un vídeo, que no es de YouTube ni de Vimeo
- **WHEN** quien edita la pega
- **THEN** lee que se abre en otra pestaña

### Requirement: Dar formato a un texto

Quien edita debe (MUST) poder dar y quitar formato a lo que tiene seleccionado, y verlo en el campo donde escribe igual que en el formulario. Debe (MUST) poder hacerlo todo sólo con el teclado. Los botones sólo se deben
(MUST) ver en el campo donde se escribe.

#### Scenario: Un color, con el teclado

- **GIVEN** una palabra seleccionada en una pregunta
- **WHEN** quien edita va a los botones, abre los colores y pasa de uno a otro con las flechas
- **THEN** la palabra cambia de color en el campo y en la página a la vez, y con **Intro** sigue escribiendo donde estaba

#### Scenario: Una dirección a medias

- **WHEN** quien edita pone un enlace a «example.org»
- **THEN** el enlace lleva a `https://example.org`

#### Scenario: Algo que no es una dirección

- **WHEN** quien edita pone un enlace a «la web de siempre»
- **THEN** lee cómo tiene que ser, y el enlace no se pone

#### Scenario: Cambiar de idea

- **GIVEN** una parte con negrita, un color y otro tamaño
- **WHEN** quien edita la selecciona y elige «Quitar el formato»
- **THEN** queda sólo el texto, con su enlace si lo tenía

### Requirement: Pegar de otro programa

Al pegar un texto en un campo con formato, debe (MUST) quedarse el formato que se puede dar ahí. El resto no se debe (MUST NOT) ver en el campo ni guardarse.

#### Scenario: De un procesador de textos

- **GIVEN** un texto con un título grande, una parte tachada, una lista y una imagen
- **WHEN** quien edita lo pega en una descripción
- **THEN** están el texto y la lista, sin el tamaño, el tachado ni la imagen

#### Scenario: Varias líneas en una pregunta

- **WHEN** quien edita pega dos párrafos en una pregunta
- **THEN** quedan en una sola línea

### Requirement: Escribir una fórmula

Quien edita debe (MUST) poder poner una fórmula donde puede dar formato, con botones o en LaTeX, y ver cómo queda antes de ponerla. Una fórmula con algo mal no se debe (MUST NOT) poder poner. Una vez puesta, debe (MUST)
poder cambiarla o quitarla con el ratón y con el teclado.

#### Scenario: Con los botones

- **WHEN** quien edita pulsa el botón de la fracción, escribe el numerador y pulsa el tabulador
- **THEN** el hueco del denominador queda seleccionado, para escribir en él

#### Scenario: Un nombre que no existe

- **WHEN** quien edita escribe `\raiz{3}` y se para
- **THEN** lee que no existe y que pruebe con `\sqrt`, y ve la fórmula como estaba antes del error

#### Scenario: Queda un hueco

- **GIVEN** una raíz sin nada dentro
- **WHEN** quien edita intenta poner la fórmula
- **THEN** lee que falta rellenar el hueco, que queda seleccionado

#### Scenario: Cambiarla con el teclado

- **GIVEN** una pregunta con una fórmula en medio
- **WHEN** quien edita llega hasta ella con las flechas y pulsa **Intro**
- **THEN** se abre con lo que tenía, y al terminar sigue escribiendo detrás de ella

### Requirement: Cómo se lee una fórmula

Al escribir una fórmula se debe (MUST) proponer cómo se lee en voz alta, y quien edita debe (MUST) poder cambiarlo. Lo que ha escrito no se debe (MUST NOT) cambiar solo.

#### Scenario: La propuesta

- **WHEN** quien edita escribe `x^2 - 4x + 5 = 0`
- **THEN** se propone «x al cuadrado menos 4 x más 5 igual a 0»

#### Scenario: Cambia la fórmula después

- **GIVEN** una fórmula con la lectura escrita a mano
- **WHEN** quien edita cambia la fórmula
- **THEN** la lectura sigue como estaba, y se avisa de que la fórmula ha cambiado

### Requirement: Elegir el aspecto de un formulario

Quien edita debe (MUST) poder elegir un tema o un color propio, cómo es la portada, y poner y quitar las tres imágenes. Mientras elige debe (MUST) ver el formulario como lo verá quien
responda, en un ordenador o en un móvil. Se debe (MUST) guardar solo y poder deshacerse, como lo demás.

#### Scenario: Cambiar de tema

- **GIVEN** un formulario con el aspecto de la universidad
- **WHEN** quien lo edita elige el tema «Bosque»
- **THEN** el formulario del centro cambia al momento
- **AND** quien responde no lo ve hasta que se publica

#### Scenario: Un color con el que no se lee

- **WHEN** alguien elige como color propio un amarillo claro
- **THEN** se le dice que en los textos se usará uno más oscuro, y se le enseña cuál
- **AND** puede quedarse con el suyo

#### Scenario: Volver atrás del todo

- **GIVEN** un formulario con tema, portada e imágenes
- **WHEN** alguien pulsa «Volver al aspecto de la universidad»
- **THEN** no queda nada de lo elegido, y se puede deshacer

### Requirement: Elegir la parte de la imagen que se ve

La imagen de cabecera se recorta de una forma distinta en cada portada y en cada pantalla. Quien edita debe (MUST) poder decir qué parte no puede faltar, y ver cómo queda en un ordenador y
en un móvil. Si la imagen es pequeña para su sitio, se debe (MUST) decir.

#### Scenario: Lo importante está en una esquina

- **GIVEN** una imagen con el dibujo abajo a la derecha
- **WHEN** quien edita dice que esa parte no puede faltar
- **THEN** el dibujo se ve entero en las dos muestras, y también al responder

### Requirement: Traducir un formulario

Quien edita debe (MUST) poder añadir idiomas y escribir en cada uno todos los textos que lee una persona, viendo el original al lado. Debe (MUST) saber cuántos faltan y poder ver sólo esos. Un idioma no se ofrece a
quien responde hasta que quien edita lo dice. Se debe (MUST) guardar solo y poder deshacerse, como lo demás.

#### Scenario: Añade el inglés

- **GIVEN** un formulario en castellano
- **WHEN** quien lo edita añade el inglés y traduce el título
- **THEN** ve cuántos textos faltan, y quien responde no ve ningún idioma nuevo
- **AND** al ofrecerlo y publicarlo, quien tiene el navegador en inglés lee el título traducido y lo demás en castellano

#### Scenario: Sólo lo que falta

- **GIVEN** una pregunta traducida, con dos opciones sin traducir
- **WHEN** quien edita pide ver lo que está sin traducir
- **THEN** ve las dos opciones y, para saber de qué son, la pregunta
- **AND** una que acaba de traducir no desaparece mientras sigue ahí

#### Scenario: Un texto con formato

- **GIVEN** una pregunta con una palabra en negrita
- **WHEN** alguien la traduce
- **THEN** puede poner en negrita la palabra que corresponda en el otro idioma

#### Scenario: Quita un idioma

- **WHEN** quien edita quita un idioma que tiene traducciones
- **THEN** se le dice cuántas se borran y que las respuestas que hayan llegado en él se quedan
- **AND** se puede deshacer

### Requirement: Lo que se repite se traduce una vez

Al terminar de escribir una traducción, los demás textos que dicen lo mismo en el original y que no tenían ninguna, o tenían la misma, deben (MUST) quedar igual. Se debe (MUST) decir cuántos son y poder dejarlo sólo en ése.

#### Scenario: Las mismas opciones en dos preguntas

- **GIVEN** dos preguntas con la opción «De acuerdo»
- **WHEN** alguien la traduce en la primera
- **THEN** la segunda queda traducida, y pone que se ha puesto en otra igual
- **AND** con «Sólo aquí», la segunda vuelve a estar como estaba

### Requirement: Saber que el original ha cambiado

Si el original de una traducción dice otra cosa que cuando se tradujo, se debe (MUST) decir, y se debe (MUST) ver qué ha cambiado. La traducción no se quita: quien edita la corrige o dice que sigue valiendo.

#### Scenario: De dos a tres

- **GIVEN** una ayuda traducida que decía «Hasta dos.»
- **WHEN** en el original pasa a decir «Hasta tres.»
- **THEN** su traducción sale como antigua, con «dos» tachado y «tres» marcado
- **AND** deja de salir así al corregirla, o al decir que sigue valiendo

#### Scenario: Duplica una pregunta traducida

- **WHEN** alguien duplica una pregunta que está traducida
- **THEN** la copia también lo está

### Requirement: Acordarse de los mensajes de los ajustes

Al traducir un formulario a un idioma, quien edita debe (MUST) saber si algún mensaje de los ajustes no está en él, y poder ir a escribirlo.

#### Scenario: Falta el mensaje al terminar

- **GIVEN** un formulario con un mensaje al terminar, sin traducir al inglés
- **WHEN** quien lo edita elige el inglés
- **THEN** lee que ese mensaje se traduce en los ajustes, y puede ir desde ahí
- **AND** cuando está traducido ya no lo lee

### Requirement: Empezar con una plantilla

La página para crear un formulario debe (MUST) ofrecer las plantillas que trae el programa, agrupadas por para qué son, y decir de cada una cuántas preguntas tiene. Una plantilla se debe (MUST) poder probar como quien
la responde antes de usarla, sin que nada de lo que se escriba se envíe ni se guarde. Al usarla se crea un borrador con todo lo que tiene la plantilla y el título que se haya puesto. Lo que tiene que escribir cada
persona debe (MUST) estar entre corchetes.

#### Scenario: Con una plantilla

- **GIVEN** una persona que puede crear formularios
- **WHEN** elige «Encuesta de satisfacción», le pone el título «Qué te ha parecido la biblioteca» y la usa
- **THEN** llega al editor, con las preguntas de la plantilla y ese título
- **AND** el formulario es suyo y no está publicado

#### Scenario: Probar una plantilla

- **GIVEN** la página de una plantilla
- **WHEN** alguien la rellena y la envía
- **THEN** ve lo que vería quien responde, con un número de ejemplo
- **AND** no se ha enviado nada, y no hay ningún formulario nuevo

#### Scenario: Una plantilla que no existe

- **WHEN** alguien abre la dirección de una plantilla que no hay
- **THEN** llega a la página para crear un formulario

### Requirement: Empezar con un documento

La página para crear un formulario debe (MUST) aceptar un documento de Word (`.docx`) o un PDF de hasta 10 MB y buscar en él títulos, preguntas, opciones, tablas y escalas. El documento no debe (MUST NOT) salir del
navegador.

#### Scenario: Con un documento de Word

- **GIVEN** un documento con el título «Encuesta sobre el comedor» y cuatro preguntas numeradas
- **WHEN** alguien lo elige en «Crear formulario»
- **THEN** ve la lista de las cuatro preguntas, cada una con sus opciones y su tipo
- **AND** al servidor no ha llegado nada

#### Scenario: Al soltarlo en la página

- **WHEN** alguien suelta un PDF en cualquier parte de «Crear formulario»
- **THEN** pasa lo mismo que al elegirlo

### Requirement: Revisar lo que se ha entendido

Antes de crear el formulario se debe (MUST) enseñar lo que se ha entendido del documento. De cada pregunta se debe (MUST) poder cambiar el tipo y se debe (MUST) poder quitar, y recuperar después. Lo que no está claro se
debe (MUST) señalar con su motivo, sin impedir que se cree el formulario.

#### Scenario: Una pregunta que no está clara

- **GIVEN** un documento con una pregunta con cuadros, que no dice cuántos se pueden marcar
- **WHEN** alguien lo elige
- **THEN** esa pregunta está resaltada, y dice que no se sabe si se puede marcar más de una
- **AND** al elegir «Varias opciones» deja de estarlo

#### Scenario: Crear el formulario

- **GIVEN** la lista de lo que se ha entendido, con una pregunta quitada
- **WHEN** alguien pulsa «Crear»
- **THEN** llega al editor, con un borrador que tiene las demás preguntas y los títulos del documento

### Requirement: Un documento que no se puede leer

Si de un documento no sale ninguna pregunta, la página debe (MUST) decir por qué y qué se puede hacer, y dejar elegir otro.

#### Scenario: Un PDF escaneado

- **WHEN** alguien elige un PDF que sólo tiene fotos de las páginas
- **THEN** lee que no tiene texto, y que pruebe con el Word del que salió

#### Scenario: Un documento sin preguntas

- **WHEN** alguien elige un documento en el que no se reconoce ninguna pregunta
- **THEN** lee qué se busca en él
- **AND** no se ha creado ningún formulario

### Requirement: Saber quién más está editando

El editor debe (MUST) decir quién más lo tiene abierto y en qué parte está, y debe (MUST) dejar ir allí. No se debe (MUST NOT) distinguir a cada persona sólo por un color. Quien usa un lector de pantalla no debe (MUST NOT) oír cada movimiento de las demás.

#### Scenario: Otra persona en una pregunta

- **GIVEN** dos personas en el editor
- **WHEN** una elige una pregunta
- **THEN** la otra ve un marco con su nombre en esa pregunta

#### Scenario: Ir a donde está

- **WHEN** alguien pulsa los círculos de arriba y elige a una persona
- **THEN** se abre lo que esa persona tiene elegido

#### Scenario: Se va

- **WHEN** una persona cierra el editor
- **THEN** en unos segundos las demás dejan de verla

### Requirement: Elegir entre dos textos

Si dos personas escriben a la vez el mismo texto, quien llega después debe (MUST) ver los dos y elegir. Hasta entonces no debe (MUST NOT) perderse ninguno, las demás deben (MUST) ver el que llegó antes, y quien tiene que elegir no debe (MUST NOT) poder publicar.

#### Scenario: Pone el suyo

- **GIVEN** alguien que ve dos textos para la misma pregunta
- **WHEN** pulsa «Poner el mío»
- **THEN** la otra persona ve ese texto

#### Scenario: Sigue con otra cosa

- **GIVEN** un texto por decidir
- **WHEN** alguien pasa a otra pregunta
- **THEN** arriba pone que falta 1 texto por decidir
- **AND** al pulsarlo vuelve a él

### Requirement: Recuperar lo que ha eliminado otra persona

Si otra persona elimina lo que alguien tiene abierto, se le debe (MUST) decir quién y qué, y se debe (MUST) poder recuperar.

#### Scenario: Era la suya

- **GIVEN** alguien con una pregunta abierta
- **WHEN** otra persona la elimina y la primera pulsa «Recuperarla»
- **THEN** la pregunta vuelve a su sitio, con todo lo que tenía

### Requirement: Dejar de poder editar

Si alguien pierde el permiso mientras edita, se le debe (MUST) decir, y debe (MUST) poder copiar los textos que no han llegado a guardarse.

#### Scenario: Estaba escribiendo

- **GIVEN** alguien que está escribiendo una ayuda
- **WHEN** quien creó el formulario le quita el permiso
- **THEN** la página dice que ya no puede cambiarlo, y le deja copiar lo que escribía

### Requirement: Reconocer los datos de una persona en un documento

Al empezar con un documento, un hueco que se llama como un teléfono, un documento de identidad, un código postal, una cuenta bancaria o una página web se debe (MUST) entender como una pregunta de ese tipo. Si pide algo más, o es de una empresa, se debe (MUST) dejar como un texto.

#### Scenario: Un impreso con los datos de quien lo rellena

- **GIVEN** un impreso con «DNI, NIE o pasaporte: `____`» y «Teléfono: `____`»
- **WHEN** alguien lo elige para empezar
- **THEN** la primera es una pregunta de DNI o NIE que admite un pasaporte, y la segunda de teléfono

#### Scenario: El número de una empresa

- **GIVEN** un impreso con «NIF de la empresa: `____`»
- **WHEN** alguien lo elige para empezar
- **THEN** es una pregunta de texto

### Requirement: Decir de qué es un número

En las propiedades de un número se debe (MUST) poder escribir de qué es, con 20 caracteres como máximo, y se debe (MUST) ver detrás del hueco mientras se escribe. Se debe (MUST) poder traducir.

#### Scenario: Pedir un importe

- **GIVEN** una pregunta de número en el editor
- **WHEN** alguien escribe `€` en «Unidad»
- **THEN** en la página se ve el símbolo detrás del hueco

### Requirement: Reconocer una hora en un documento

Al empezar con un documento, un hueco que pide una hora del día se debe (MUST) entender como una pregunta de hora. Si pide cuántas horas son, no.

#### Scenario: La hora de llegada

- **GIVEN** un impreso con «Hora de llegada: `____`» y «Horas de clase: `____`»
- **WHEN** alguien lo elige para empezar
- **THEN** la primera es una pregunta de hora, y la segunda no

### Requirement: Pedir que se acepte un texto

En el editor se debe (MUST) poder añadir una pregunta para aceptar un texto, y escribir el texto y lo que se lee junto a la casilla. Al crearla debe (MUST) ser obligatoria, y se debe (MUST) poder quitar.

#### Scenario: Añadir unas bases

- **WHEN** alguien añade «Aceptar un texto» y escribe las bases
- **THEN** en la página se leen encima de la casilla, que es obligatoria

### Requirement: Reconocer un texto que se acepta en un documento

Al empezar con un documento, un cuadro solo con su frase se debe (MUST) entender como una casilla para aceptar un texto. Si la frase dice que se acepta o que se ha leído, debe (MUST) ser obligatoria; si dice que se autoriza algo, no.

#### Scenario: Un cuadro al final del impreso

- **GIVEN** un impreso que acaba con «☐ He leído y acepto las normas»
- **WHEN** alguien lo elige para empezar
- **THEN** es una casilla obligatoria para aceptar un texto, y no una lista con una sola opción

### Requirement: Qué depende de una pregunta

En las propiedades de una pregunta se debe (MUST) leer qué aparece según lo que se responda en ella, y poder ir a ello.

#### Scenario: Desde una cantidad

- **GIVEN** una pregunta que depende de «¿Cuánto cuesta?»
- **WHEN** alguien elige «¿Cuánto cuesta?»
- **THEN** lee cuál depende de ella, y al pulsarla va a sus propiedades

### Requirement: Comparar con otra respuesta

En las propiedades de una fecha, una hora o un número se debe (MUST) poder elegir la pregunta anterior con la que se compara, y leer un ejemplo de lo que vale. En las de la otra pregunta se debe (MUST) leer de cuáles es el límite.

#### Scenario: No antes que la ida

- **GIVEN** una pregunta con el día de ida y otra con el de vuelta
- **WHEN** alguien elige la de vuelta, pulsa «No antes que otra fecha» y pone un día después
- **THEN** lee que si en la ida se pone el 10 de marzo, en la vuelta vale desde el 11

#### Scenario: No hay con qué comparar

- **WHEN** antes no hay ninguna pregunta del mismo tipo
- **THEN** no se ofrece

#### Scenario: Duplicar las dos

- **GIVEN** un bloque con las dos preguntas
- **WHEN** alguien lo duplica
- **THEN** la vuelta de la copia se compara con la ida de la copia

### Requirement: Comparar con el día en que se responde

En las propiedades de una fecha se debe (MUST) poder elegir el día en que se responde, también si antes no hay ninguna otra fecha, y leer un ejemplo de lo que vale.

#### Scenario: La primera fecha del formulario

- **WHEN** alguien pulsa «No antes que otra fecha» en la primera fecha, y pone 15 días después
- **THEN** lee que si se responde el 10 de marzo, vale desde el 25

### Requirement: Elegir cuándo es obligatoria

En las propiedades de una pregunta se debe (MUST) poder elegir con qué respuestas es obligatoria. En la página se debe (MUST) leer esa condición, y desde la otra pregunta se debe (MUST) poder ir a las que dependen de ella.

#### Scenario: Se marca como obligatoria siempre

- **GIVEN** una pregunta que es obligatoria con una condición
- **WHEN** alguien marca «Obligatoria», y después lo desmarca
- **THEN** la condición sigue como estaba

### Requirement: Elegir que un bloque sea un aviso

En las propiedades de un bloque se debe (MUST) poder elegir que sea un aviso, y que no deje enviar. En la página se debe (MUST) ver como lo verá quien responda.

#### Scenario: Un aviso que para

- **WHEN** alguien elige «Un aviso que no deja enviar»
- **THEN** en la página pone «Así no se puede enviar» encima de su título, y se le pide con qué respuestas aparece

### Requirement: Elegir qué opciones se ofrecen con cada respuesta

En las propiedades de una pregunta de opciones se debe (MUST) poder elegir de qué otra dependen, y marcar las que se ofrecen con cada una de sus respuestas. Se debe (MUST) decir cuáles se ofrecen siempre. Desde la otra pregunta se debe (MUST) poder ir a las que dependen de ella.

#### Scenario: Los edificios de cada campus

- **GIVEN** una pregunta con dos campus y otra con cuatro edificios
- **WHEN** alguien marca «No siempre las mismas» en la segunda, y los edificios de cada campus
- **THEN** junto a cada campus lee cuántas opciones se ofrecen con él, y sobre la pregunta, «Opciones según ¿En qué campus?»

#### Scenario: La pregunta de la que depende se copia con ella

- **GIVEN** una página con la pregunta del campus y la del edificio
- **WHEN** alguien duplica la página
- **THEN** en la copia, el edificio depende del campus de la copia

### Requirement: Escribir un cálculo

La fórmula se debe (MUST) leer y escribir con los nombres de las preguntas y con las funciones en castellano. Se debe (MUST) poder añadir cualquier pregunta de antes, sus opciones y cualquier función desde una lista, sin escribir su nombre. Lo que está mal se debe (MUST) decir debajo, cuando se deja de escribir.

#### Scenario: Añadir el importe

- **GIVEN** un formulario con «¿Cuántas noches?»
- **WHEN** alguien añade un cálculo, elige esa pregunta en la lista y escribe `* 40`
- **THEN** lee `[¿Cuántas noches?] * 40`, y sobre la pregunta, «Se calcula con ¿Cuántas noches?»

#### Scenario: Cambia el nombre de la pregunta

- **GIVEN** una fórmula con «¿Cuántas noches?»
- **WHEN** alguien cambia el texto de esa pregunta por «Noches»
- **THEN** en la fórmula se lee `[Noches]`, y sigue calculando lo mismo

#### Scenario: Se copia la página

- **GIVEN** una página con las noches y el importe
- **WHEN** alguien la duplica
- **THEN** el importe de la copia se calcula con las noches de la copia

### Requirement: Probar un cálculo

Junto a la fórmula se debe (MUST) poder responder las preguntas que usa y ver qué sale. Esas respuestas no se deben (MUST NOT) guardar.

#### Scenario: Ver qué sale con tres noches

- **GIVEN** una fórmula con las noches y el tipo de habitación
- **WHEN** alguien abre «Pruébalo», pone 3 noches y elige la doble
- **THEN** lee el importe que saldría

### Requirement: Dejar que se cambie lo calculado

Junto a la fórmula se debe (MUST) poder elegir si quien responde cambia el resultado. Si se elige, la pregunta se debe (MUST) poder hacer obligatoria, y sobre ella se debe (MUST) leer que se puede cambiar.

#### Scenario: Elegirlo

- **GIVEN** un importe que se calcula con las noches
- **WHEN** alguien marca «Se puede cambiar»
- **THEN** sobre la pregunta lee «Se calcula con ¿Cuántas noches?, y se puede cambiar»

### Requirement: Cerrar una lista larga

En una pregunta con opciones, de las que se eligen una o varias, se debe (MUST) poder decidir si se ven todas o al desplegar. Con más de doce a la vista, el editor debe (MUST) decir que al desplegar se pueden buscar.

#### Scenario: Pegar ochenta asignaturas

- **GIVEN** una pregunta de varias opciones
- **WHEN** alguien pega una lista de ochenta
- **THEN** lee que son muchas, y que al desplegar se pueden buscar

### Requirement: Decir qué tiene una tabla

De una tabla se debe (MUST) poder decir qué columnas tiene, qué se escribe en cada una y si es obligatoria, cuántas filas puede tener y cómo se llama cada fila. Al cambiar el tipo de una columna se debe (MUST) conservar su nombre.

#### Scenario: Una tabla de autores

- **GIVEN** una tabla recién añadida
- **WHEN** alguien escribe `autor` en «Cada fila es»
- **THEN** en el formulario pone «Añadir autor» y «Autor 1»

#### Scenario: Pegar los nombres de las columnas

- **GIVEN** una lista de cuatro nombres copiada de otro programa
- **WHEN** alguien la pega en una columna
- **THEN** hay una columna por cada línea

### Requirement: Elegir una columna en una fórmula

Al escribir un cálculo, debajo de cada tabla que va antes se deben (MUST) ofrecer sus columnas. Si una columna se usa sin juntar sus filas, se debe (MUST) decir con qué funciones se juntan.

#### Scenario: Multiplicar una columna

- **GIVEN** una tabla de gastos con la columna «Importe»
- **WHEN** alguien escribe `[Gastos: Importe] * 2`
- **THEN** lee que ahí hay un número en cada fila, y que lo junte con `SUMA` o con otra función

### Requirement: Escribir cómo se calcula una columna

En las propiedades de una tabla se debe (MUST) poder decir que una columna se calcula, y escribir su fórmula con los nombres de las demás columnas. Se deben (MUST) ofrecer las columnas que van antes y las preguntas que van antes de la tabla. Lo que esté mal se debe (MUST) decir en esa columna.

#### Scenario: Añadir una columna a la fórmula

- **GIVEN** una tabla con las columnas «Kilómetros» e «Importe»
- **WHEN** alguien marca que el importe se calcula y elige «Kilómetros» en la lista
- **THEN** en la fórmula pone `[Kilómetros]`, y puede probarla sin publicar

#### Scenario: Mover delante la que se calcula

- **GIVEN** esa fórmula ya escrita
- **WHEN** alguien sube «Importe» por encima de «Kilómetros»
- **THEN** lee en esa columna que usa una que está después

### Requirement: Una plantilla que hace las cuentas

Entre las plantillas debe (MUST) haber una para justificar los gastos de un viaje, que sume las facturas y los kilómetros y diga cuánto queda por pagar.

#### Scenario: Dos facturas y un trayecto

- **GIVEN** un formulario creado con esa plantilla
- **WHEN** alguien pone dos facturas de 120,50 € y 19,50 €, un trayecto de 100 kilómetros y un adelanto de 100 €
- **THEN** lee que en total son 166 €, y que quedan 66 € por pagarle

#### Scenario: Le han adelantado de más

- **GIVEN** esas mismas facturas
- **WHEN** el adelanto es de 200 €
- **THEN** lee un aviso de que tendrá que devolver la diferencia

### Requirement: Elegir cómo tiene que ser un texto

En las propiedades de un texto y de un correo se debe (MUST) poder elegir de una lista qué se admite, y escribir los textos de esa regla. Cambiar de regla no debe (MUST NOT) perder los que ya estaban escritos.

#### Scenario: Dos códigos

- **GIVEN** una pregunta de texto
- **WHEN** alguien elige «Lo que empiece por…», escribe `TFG-`, pulsa Intro y escribe `TFM-`
- **THEN** la pregunta admite lo que empieza por cualquiera de los dos

#### Scenario: Una regla a medias

- **GIVEN** un correo con «Lo que acabe en…» y ningún texto escrito
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y un enlace lleva al hueco que falta

### Requirement: Escribir las preguntas de la unidad

Las preguntas que rellena la unidad se deben (MUST) poder escribir con el mismo editor, en un apartado que dice que quien responde no lo ve. De cada una se debe (MUST) poder elegir si quien respondió lee la respuesta. Al principio no la lee.

#### Scenario: Un importe para quien lo pidió

- **GIVEN** alguien que edita una solicitud de ayudas
- **WHEN** añade para la unidad «Importe concedido» y marca que quien respondió la puede leer
- **THEN** en el editor se ve cuál la lee, y las demás siguen siendo sólo para la unidad

#### Scenario: Sólo se traduce lo que se lee

- **GIVEN** un formulario en dos idiomas con preguntas para la unidad
- **WHEN** alguien mira qué falta por traducir
- **THEN** de ese apartado sólo están las que lee quien respondió

### Requirement: Elegir para qué estados es una pregunta de la unidad

En una solicitud, de cada pregunta de la unidad se debe (MUST) poder elegir para qué estados hace falta, entre aquellos en los que se pone a mano. En el editor se debe (MUST) leer en la propia pregunta. Si se quita un estado, deja de hacer falta para él.

#### Scenario: El importe, para conceder

- **GIVEN** una solicitud con «Importe concedido» para la unidad
- **WHEN** alguien marca que hace falta para «Aceptada»
- **THEN** en la pregunta se lee que hace falta para «Aceptada»

#### Scenario: Se quita el estado

- **GIVEN** una pregunta que hace falta para «Concedida en parte»
- **WHEN** alguien quita ese estado
- **THEN** la pregunta ya no hace falta para él, y el formulario se puede publicar

### Requirement: Dar un documento

Quien edita un formulario debe (MUST) poder añadir documentos a una pregunta o a un bloque, cambiar el fichero de uno y quitarlo. Cada uno empieza con un título sacado del nombre de su fichero.

#### Scenario: Añadir un modelo

- **GIVEN** una pregunta que pide una carta
- **WHEN** alguien añade «modelo_de_carta.docx»
- **THEN** pone «Modelo de carta», con el foco en ese campo para cambiarlo, y en el centro se ve como lo verá quien responde

#### Scenario: Ha salido otro modelo

- **GIVEN** una pregunta con un documento que se llama «Modelo de carta»
- **WHEN** alguien cambia su fichero
- **THEN** sigue llamándose igual, y quien abre el formulario descarga el nuevo cuando se publica

#### Scenario: Un fichero que no se puede dar

- **GIVEN** un fichero que es un programa, que está vacío o que pesa más de 10 MB
- **WHEN** alguien lo elige
- **THEN** dice por qué no vale, y los demás documentos siguen ahí

### Requirement: Los documentos también se miran

Un documento debe (MUST) pasar por el antivirus antes de guardarse. En una instalación de producción sin antivirus no se pueden añadir, y el editor no ofrece hacerlo.

#### Scenario: Un documento con un virus

- **GIVEN** un documento con un virus
- **WHEN** alguien lo añade a una pregunta
- **THEN** no se guarda, y dice que tiene un virus

### Requirement: Decir cómo es un horario

En las propiedades de un horario se debe (MUST) poder decir entre qué fechas puede estar, qué días de la semana se pueden elegir, desde y hasta qué hora, y qué días no se cuentan, con su motivo.

#### Scenario: De lunes a jueves, y sin Navidad

- **GIVEN** un horario recién añadido
- **WHEN** alguien quita los viernes y añade «Navidad» con sus dos fechas
- **THEN** en la vista previa no se puede elegir el viernes, y los lunes de Navidad no se cuentan

### Requirement: Una plantilla para una convocatoria

Entre las plantillas debe (MUST) haber una para una convocatoria de ayudas, con unos requisitos que no dejen seguir a quien no los cumple, unos méritos que se puntúen solos, con un máximo para cada clase, y los puntos que comprueba la unidad.

#### Scenario: Los puntos de los méritos

- **GIVEN** la convocatoria de la plantilla, en la que las publicaciones dan 40 puntos como mucho
- **WHEN** alguien pone seis libros, de 8 puntos cada uno
- **THEN** lee que por las publicaciones tiene 40

#### Scenario: Sin ningún mérito

- **WHEN** alguien no pone ninguna publicación
- **THEN** no tiene ningún punto por ellas

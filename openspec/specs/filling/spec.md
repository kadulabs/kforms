# filling Specification

## Purpose

Cómo se rellena un formulario en el navegador: abrirlo con su dirección, ir paso a paso, corregir lo que está mal, dejarlo a medias y
revisarlo antes de enviarlo.

## Requirements

### Requirement: Abrir un formulario con su dirección

Un formulario se debe (MUST) poder abrir con su dirección y sin tener cuenta. Se ven su título, su descripción y sus preguntas, en el orden en
que están escritas.

#### Scenario: Alguien recibe la dirección

- **GIVEN** un formulario con la dirección `material-audiovisual`
- **WHEN** alguien abre `/material-audiovisual`
- **THEN** ve el título del formulario y las preguntas de su primera página

#### Scenario: Ese formulario no existe

- **WHEN** alguien abre `/no-esta`
- **THEN** la página dice que no existe, con un camino al inicio

### Requirement: Rellenar por pasos

Cada página de un formulario es un paso, y el último es revisar. Se debe (MUST) ver en qué paso se está y cuántos hay. Volver atrás no debe
(MUST NOT) perder nada, tampoco con el botón del navegador. Un formulario de una sola página no tiene pasos: se envía desde ella.

#### Scenario: Ir y volver

- **GIVEN** alguien que ha rellenado la primera página y está en la segunda
- **WHEN** pulsa el botón de atrás del navegador
- **THEN** vuelve a la primera, con lo que había puesto

#### Scenario: Saltarse un paso

- **WHEN** alguien abre la dirección del último paso sin haber respondido lo obligatorio del primero
- **THEN** llega al primero

#### Scenario: Una sola página

- **GIVEN** un formulario con una página
- **WHEN** alguien lo abre
- **THEN** ve cuántas preguntas tiene, y el botón de enviar

### Requirement: Cada error, junto a su pregunta

Al salir de una pregunta con una respuesta que no vale, se debe (MUST) decir junto a ella cómo corregirla. Al avanzar con algo mal, no se
debe (MUST NOT) pasar al paso siguiente, y un resumen debe (MUST) llevar a cada pregunta.

#### Scenario: Un número que se pasa

- **GIVEN** una pregunta con máximo 200
- **WHEN** alguien escribe 250 y pasa a la siguiente pregunta
- **THEN** junto a la pregunta dice «El máximo es 200.»
- **AND** al escribir 25 desaparece

#### Scenario: Pulsar otra cosa después de equivocarse

- **GIVEN** alguien que ha escrito 250 y sigue en ese campo
- **WHEN** pulsa con el ratón una opción de la pregunta siguiente
- **THEN** la opción queda elegida, aunque el error que aparece la haya movido

#### Scenario: Pasar por una pregunta sin responderla

- **WHEN** alguien pasa con el teclado por una pregunta obligatoria sin escribir nada
- **THEN** todavía no se dice nada

#### Scenario: Avanzar con dos preguntas mal

- **WHEN** alguien pulsa «Siguiente» con dos preguntas mal
- **THEN** sigue en el mismo paso, y el foco va a un resumen que nombra las dos
- **AND** al pulsar una del resumen, el foco va a su campo

### Requirement: Seguir más tarde

Lo escrito se debe (MUST) guardar en el navegador en cuanto se escribe, también si está a medias, y se debe (MUST) poder borrar. Al enviarlo, se
borra solo. Hasta entonces, no debe (MUST NOT) salir de él.

#### Scenario: Cerrar y volver

- **GIVEN** alguien que ha rellenado parte de un formulario
- **WHEN** cierra el navegador y vuelve a abrir la dirección
- **THEN** encuentra lo que había escrito

#### Scenario: Empezar de nuevo

- **WHEN** alguien pide borrar lo que ha escrito, y lo confirma
- **THEN** el formulario está en blanco, y en el navegador no queda nada

#### Scenario: Después de enviar

- **WHEN** alguien envía el formulario y lo vuelve a abrir
- **THEN** está en blanco

#### Scenario: El navegador no deja guardar

- **WHEN** el navegador no permite guardar nada
- **THEN** el formulario se puede rellenar igual, y no dice que esté guardado

### Requirement: Revisar antes de enviar

El último paso debe (MUST) enseñar todas las respuestas, página a página, como las lee una persona. Desde cada página se debe (MUST) poder volver a
cambiarla. Lo que no se ha respondido, también se ve.

#### Scenario: Cambiar algo desde la revisión

- **GIVEN** alguien que está revisando
- **WHEN** pulsa «Cambiar» en la primera página y corrige su nombre
- **THEN** un solo botón lo devuelve a la revisión, con el nombre corregido y el resto igual

### Requirement: Se rellena sin ratón y en el móvil

Las páginas de rellenar y de revisar no deben (MUST NOT) incumplir nada del nivel AA de las WCAG 2.2 que pueda encontrar una comprobación
automática. Se deben (MUST) poder completar sólo con el teclado y en una ventana de 320 píxeles de ancho.

#### Scenario: Sólo con el teclado

- **WHEN** alguien rellena el formulario de ejemplo sin tocar el ratón
- **THEN** llega a la revisión
- **AND** en cada paso el foco empieza en su título

### Requirement: De quién es y para quién

Antes de responder se debe (MUST) ver a quién va dirigido el formulario, quién es responsable y cómo se contacta, si lo dice.

#### Scenario: Un correo de contacto

- **GIVEN** un formulario con el contacto `aulas@example.org`
- **WHEN** alguien lo abre
- **THEN** lo ve, y al pulsarlo puede escribir

### Requirement: Una dirección antigua

Una dirección que un formulario tuvo mientras estaba publicado debe (MUST) seguir llevando a él, sin perder lo que estuviera a medias.

#### Scenario: Un cartel con la dirección de antes

- **GIVEN** un formulario publicado que ha cambiado de dirección
- **WHEN** alguien abre la antigua
- **THEN** llega al formulario, y el navegador enseña la nueva

### Requirement: Un formulario cerrado

Al abrir un formulario que ya no recibe respuestas se debe (MUST) decir, con su título y con quién contactar, si lo dice. No se deben (MUST NOT) dar sus
preguntas.

#### Scenario: Llegar tarde

- **GIVEN** un formulario cerrado con el contacto `aulas@example.org`
- **WHEN** alguien abre su dirección
- **THEN** ve su título, que ya no recibe respuestas y ese contacto

### Requirement: Un orden para cada persona

Si las preguntas de un bloque salen en orden aleatorio, cada persona debe (MUST) verlas en un orden elegido al azar, que no debe (MUST NOT) cambiar mientras responde.

#### Scenario: Vuelve más tarde

- **GIVEN** alguien que ha respondido una parte y ha cerrado la página
- **WHEN** vuelve a abrir el formulario en ese navegador
- **THEN** ve las preguntas en el mismo orden que antes

#### Scenario: Revisa lo que ha respondido

- **WHEN** llega a la revisión
- **THEN** las respuestas están en el orden en que ha visto las preguntas

#### Scenario: Quien recibe las respuestas

- **GIVEN** dos personas que han visto las preguntas en orden distinto
- **WHEN** quien gestiona el formulario abre las respuestas
- **THEN** las dos están en el orden del formulario

### Requirement: Una opción que va sola

En una pregunta de varias respuestas, marcar «Ninguna de las anteriores» o «Todas las anteriores» debe (MUST) quitar las demás, y marcar otra debe (MUST) quitar esa.

#### Scenario: Cambia de idea

- **GIVEN** alguien que ha marcado dos opciones
- **WHEN** marca «Ninguna de las anteriores»
- **THEN** es la única que queda marcada

### Requirement: Las opciones, en un orden para cada persona

Si las opciones de una pregunta salen en orden aleatorio, cada persona debe (MUST) verlas en un orden elegido al azar, que no debe (MUST NOT) cambiar mientras responde.

#### Scenario: Vuelve a la pregunta

- **WHEN** alguien vuelve a abrir el formulario a medias en ese navegador
- **THEN** ve las opciones en el mismo orden que antes

### Requirement: Marcar un nivel

Una valoración y una recomendación se deben (MUST) poder responder con el dedo, con el ratón y con el teclado, y deben (MUST) decir con palabras qué nivel se ha marcado. Si no son obligatorias, se
debe (MUST) poder quitar lo marcado.

#### Scenario: Con un lector de pantalla

- **GIVEN** una valoración de cinco estrellas en la que el 1 es «Muy mala»
- **WHEN** alguien llega a la primera
- **THEN** oye «1 de 5, Muy mala»

#### Scenario: La marcó sin querer

- **GIVEN** una valoración que no es obligatoria
- **WHEN** alguien pulsa «Desmarcar»
- **THEN** queda sin responder

#### Scenario: Once números en un móvil estrecho

- **WHEN** alguien abre una recomendación en un móvil de 320 píxeles de ancho
- **THEN** caben los once números, y cada uno se puede pulsar con el dedo

### Requirement: Responder una escala por filas

En una ventana ancha, una escala debe (MUST) verse como una tabla, con las opciones en columnas. Si no caben, cada fila debe (MUST) llevar debajo sus opciones escritas.

#### Scenario: En un móvil estrecho

- **WHEN** alguien abre una escala de cinco opciones en un móvil
- **THEN** lee cada opción junto a su marca, sin mover la página hacia los lados

#### Scenario: Se deja filas

- **GIVEN** una escala obligatoria con dos filas sin responder
- **WHEN** alguien pulsa **Siguiente**
- **THEN** ve señaladas esas dos filas, y desde el aviso de arriba llega a la primera

### Requirement: Poner en orden

Las opciones se deben (MUST) poder ordenar arrastrándolas y también con botones. Mientras alguien no las ordene ni diga que le vale el orden que hay, la pregunta debe (MUST) contar como sin
responder.

#### Scenario: Con el teclado

- **GIVEN** alguien que no usa ratón
- **WHEN** pulsa dos veces el botón **Bajar** de la primera opción
- **THEN** queda la tercera, el botón sigue elegido y un lector de pantalla dice en qué puesto está

#### Scenario: Le parece bien como está

- **GIVEN** una pregunta obligatoria sin ordenar
- **WHEN** alguien pulsa **Me vale este orden**
- **THEN** cuenta como respondida, con ese orden

#### Scenario: Con el dedo

- **WHEN** alguien arrastra una opción desde su asa hasta el principio
- **THEN** ve dónde va a quedar mientras la mueve, y al soltarla es la primera

### Requirement: Preguntas numeradas

Si el formulario lo pide, cada pregunta debe (MUST) llevar delante su número, también en los errores y al revisar. Los números deben (MUST) ir seguidos de una página a otra, en el orden en que las ve
cada persona.

#### Scenario: Se deja una sin responder

- **GIVEN** un formulario numerado
- **WHEN** alguien se deja la segunda pregunta, que es obligatoria
- **THEN** en la lista de lo que falta por corregir lee su número

#### Scenario: En la segunda página

- **GIVEN** una primera página con dos preguntas
- **WHEN** alguien pasa a la segunda
- **THEN** su primera pregunta es la 3

### Requirement: Sin la lista de pasos

Si el formulario lo pide, quien responde no debe (MUST NOT) ver qué páginas hay, y debe (MUST) leer cuántas preguntas son.

#### Scenario: Va a la página siguiente

- **GIVEN** un formulario de tres páginas con los pasos ocultos
- **WHEN** alguien termina la primera
- **THEN** pasa a la segunda con el mismo botón, y no sabe cuántas quedan

### Requirement: Cada persona, sus preguntas

Lo que depende de una respuesta debe (MUST) aparecer o desaparecer al darla, sin cambiar de página. Si algo aparece se debe (MUST) decir a quien usa un lector de pantalla, y el foco no se debe (MUST NOT)
mover.

#### Scenario: Marca que sí

- **GIVEN** una pregunta que sólo aparece si se ha marcado «Sí»
- **WHEN** alguien marca «Sí»
- **THEN** la pregunta aparece debajo, y se dice que hay una más

#### Scenario: Marca otra cosa y vuelve

- **GIVEN** alguien que ha respondido una pregunta que ha aparecido
- **WHEN** marca «No» y después «Sí» otra vez
- **THEN** encuentra lo que había escrito

### Requirement: Un camino para cada persona

La lista de pasos debe (MUST) enseñar sólo las páginas de quien responde, y debe (MUST) decir que lo demás depende de sus respuestas mientras no se sepa.

#### Scenario: Una respuesta que termina

- **GIVEN** una respuesta que lleva a terminar
- **WHEN** alguien la marca y termina la página
- **THEN** pasa a revisar lo respondido, sin ver las demás páginas

#### Scenario: Vuelve atrás

- **GIVEN** alguien que ha saltado de la página 1 a la 3
- **WHEN** pulsa «Anterior»
- **THEN** vuelve a la 1

### Requirement: Responder con imágenes

Quien responde debe (MUST) ver la imagen de un bloque y la de una pregunta antes de lo que tiene que responder, y elegir una opción pulsando su imagen. Quien no las ve debe (MUST) saber lo que hay en ellas,
con un lector de pantalla o con «Escuchar», y de las que son un adorno no se debe (MUST NOT) decir nada.

#### Scenario: Elige pulsando una imagen

- **GIVEN** una pregunta con cuatro opciones, cada una con su imagen
- **WHEN** quien responde pulsa la segunda
- **THEN** queda elegida, y se ve cuál es

#### Scenario: Sin ver la pantalla

- **GIVEN** esa misma pregunta, y un lector de pantalla
- **WHEN** quien responde llega a la segunda opción
- **THEN** oye su nombre y, después, lo que se ve en su imagen

#### Scenario: En un móvil

- **WHEN** alguien abre en un móvil un formulario con imágenes
- **THEN** ninguna se sale de la página, y las de las opciones van de dos en dos

### Requirement: Responder con un vídeo

Quien responde debe (MUST) leer en qué web está un vídeo antes de verlo. A esa web no se le debe (MUST NOT) pedir nada hasta que lo pulsa, ni se le debe (MUST NOT) decir qué formulario es. Lo que se dice en el vídeo
debe (MUST) poder leerse sin verlo, si quien edita lo ha escrito.

#### Scenario: No lo pulsa

- **GIVEN** un formulario con un vídeo de otra web
- **WHEN** alguien lo abre, responde y lo envía sin pulsar el vídeo
- **THEN** la otra web no ha recibido nada

#### Scenario: Lo pulsa

- **WHEN** quien responde pulsa un vídeo de YouTube
- **THEN** se reproduce en el formulario, y lo que ya había escrito sigue ahí

#### Scenario: No se puede ver

- **GIVEN** un vídeo que es un fichero, y que ya no está en su sitio
- **WHEN** quien responde lo pulsa
- **THEN** lee que aquí no se puede ver, y tiene un enlace para abrirlo

#### Scenario: No puede oírlo

- **GIVEN** un vídeo con lo que se dice en él
- **WHEN** quien responde pulsa «Leer lo que se dice»
- **THEN** lo lee debajo, sin haberse conectado con la otra web

### Requirement: Responder un formulario con formato

Quien responde debe (MUST) ver el formato de cada texto, con colores que se lean también en el fondo crema y en el oscuro. Un enlace a una web se debe (MUST) abrir en otra pestaña, y debe (MUST) verse que es así.
Al escuchar un texto sólo se deben (MUST) oír sus palabras.

#### Scenario: Pulsa un enlace a medias

- **GIVEN** un formulario con un enlace en su descripción, y varias preguntas ya respondidas
- **WHEN** quien responde pulsa el enlace
- **THEN** la web se abre en otra pestaña, y en la primera sigue lo que había respondido

#### Scenario: Una dirección escrita tal cual

- **GIVEN** una ayuda que dice «Está en `https://example.org/bases`.»
- **WHEN** alguien abre el formulario
- **THEN** puede pulsar la dirección, que no incluye el punto

#### Scenario: Lo que llega

- **GIVEN** una pregunta con una palabra en rojo
- **WHEN** alguien la responde
- **THEN** en la tabla de respuestas y en las descargas está su texto, sin nada más

### Requirement: Responder un formulario con fórmulas

Quien responde debe (MUST) ver las fórmulas dibujadas, con el color y el tamaño del texto, también al repasar lo que va a enviar. Quien usa un lector de pantalla o las escucha debe (MUST) oír cómo se leen. Si no se pueden
dibujar, se debe (MUST) ver cómo se leen.

#### Scenario: No cabe en el móvil

- **GIVEN** una fórmula más ancha que la pantalla
- **WHEN** alguien abre el formulario
- **THEN** la fórmula se mueve hacia los lados, también con el teclado, y la página no

#### Scenario: Se corta la conexión

- **GIVEN** un formulario con fórmulas
- **WHEN** no llega lo que las dibuja
- **THEN** en su lugar se lee «1 entre 2», y se puede responder

#### Scenario: Un formulario sin fórmulas

- **WHEN** alguien lo abre
- **THEN** no se descarga lo que las dibuja

### Requirement: Responder un formulario con su aspecto

El formulario se debe (MUST) ver con los colores, las imágenes y la portada que ha elegido quien lo creó. El nombre o el logotipo de la universidad y las ayudas de lectura deben (MUST) estar
siempre arriba. Con cualquier tema y cualquier color, los textos deben (MUST) tener un contraste de 4,5 a 1. Ninguna imagen debe (MUST NOT) quedar debajo de un texto.

#### Scenario: Con una imagen de fondo

- **GIVEN** un formulario con una imagen de fondo
- **WHEN** alguien lo abre en una ventana ancha
- **THEN** la ve alrededor de las preguntas, que están sobre su propio fondo
- **AND** en un móvil ni se ve ni se descarga

#### Scenario: Una imagen de cabecera, sin verla

- **GIVEN** una imagen de cabecera de la que se ha escrito qué se ve
- **WHEN** alguien abre el formulario con un lector de pantalla
- **THEN** oye lo que se ha escrito

### Requirement: Dónde se lee de qué va

La portada debe (MUST) poder estar al lado de las preguntas, encima de ellas, en una página aparte o quedarse en el título. En todas se debe (MUST) poder leer la descripción, a quién va dirigido,
quién es responsable y cómo se contacta antes de responder.

#### Scenario: En una página aparte

- **GIVEN** un formulario con la portada en una página aparte
- **WHEN** alguien lo abre
- **THEN** lee de qué va, sin ninguna pregunta, y llega a la primera al pulsar «Empezar»

#### Scenario: Vuelve a un formulario a medias

- **GIVEN** alguien que ya había respondido algo
- **WHEN** lo abre otra vez y llega a la página aparte
- **THEN** el botón dice «Seguir», y lo que había escrito sigue ahí

#### Scenario: Una página aparte con tiempo máximo

- **GIVEN** un formulario con tiempo máximo y la portada en una página aparte
- **WHEN** alguien lo abre
- **THEN** hay una sola página antes de las preguntas, que dice de qué va y cuánto tiempo hay

#### Scenario: Sólo el título

- **GIVEN** un formulario cuya portada es sólo el título
- **WHEN** alguien pulsa «De qué va»
- **THEN** lee la descripción y el contacto, sin salir de la página

### Requirement: Escribir un número

En una pregunta de número se deben (MUST) poder separar los miles con un punto o con un espacio, y los decimales con una coma. Lo que no se sabe qué número es no se debe (MUST NOT) enviar como si lo
fuera.

#### Scenario: Con el punto de los miles

- **WHEN** alguien responde «1.500» a una pregunta sin decimales
- **THEN** se guarda el número 1500

#### Scenario: Con miles y decimales

- **GIVEN** una pregunta que admite dos decimales
- **WHEN** alguien responde «1.234,5»
- **THEN** se guarda el número 1234,5

#### Scenario: Con tres decimales

- **GIVEN** una pregunta que admite tres decimales
- **WHEN** alguien responde «1.125»
- **THEN** se guarda el número 1,125

#### Scenario: No se sabe qué número es

- **WHEN** alguien responde «1.23.456»
- **THEN** junto a la pregunta dice que escriba un número

### Requirement: Leerlo en otro idioma

Un formulario que se ofrece en varios idiomas se debe (MUST) abrir en el último que eligió esa persona o, si no ha elegido, en el primero de los de su navegador que tenga el formulario. Se debe (MUST) poder cambiar en cualquier momento, con todos los idiomas a la vista y cada uno con su propio nombre, sin perder lo que se ha respondido.

#### Scenario: Con el navegador en inglés

- **GIVEN** un formulario en castellano, con sus textos en inglés
- **WHEN** lo abre alguien que tiene el navegador en inglés
- **THEN** lee en inglés las preguntas, los botones, los errores y las fechas

#### Scenario: Lo cambia a medias

- **GIVEN** alguien que ha respondido dos preguntas en inglés
- **WHEN** elige el catalán
- **THEN** lo lee todo en catalán, con esas dos respuestas donde estaban
- **AND** el próximo formulario que abra y que esté en catalán se abre así

#### Scenario: En ninguno de los suyos

- **WHEN** lo abre alguien que tiene el navegador en un idioma que el formulario no tiene
- **THEN** lo lee en el idioma en que se escribió

#### Scenario: Un enlace que dice el idioma

- **WHEN** alguien abre la dirección del formulario con `?lang=en`
- **THEN** lo lee en inglés

#### Scenario: Un formulario en un solo idioma

- **WHEN** alguien lo abre
- **THEN** no se le ofrece elegir

### Requirement: Lo que no está traducido

Un texto sin traducir se debe (MUST) ver en el idioma en que se escribió, y la página debe (MUST) avisar de que falta alguno. Un lector de pantalla debe (MUST) saber en qué idioma está cada texto.

#### Scenario: Falta una pregunta

- **GIVEN** un formulario con todo en inglés menos una pregunta
- **WHEN** alguien lo lee en inglés
- **THEN** esa pregunta sale en castellano, lee que parte del texto está sin traducir, y puede responder

#### Scenario: Un idioma en el que no están los botones

- **GIVEN** un formulario en castellano traducido al alemán
- **WHEN** alguien lo lee en alemán
- **THEN** las preguntas están en alemán, y los botones y los mensajes, en castellano

### Requirement: De derecha a izquierda

Un formulario que se lee en un idioma que se escribe de derecha a izquierda se debe (MUST) ver en ese sentido, también en un móvil.

#### Scenario: En árabe

- **WHEN** alguien elige el árabe
- **THEN** los textos empiezan a la derecha, las casillas están a la derecha de sus opciones, y no hay que desplazar la página de lado

### Requirement: Escribir un número en inglés

Quien lee un formulario en inglés debe (MUST) poder separar los miles con una coma y los decimales con un punto.

#### Scenario: Con miles y decimales, en inglés

- **GIVEN** alguien que lee en inglés una pregunta que admite dos decimales
- **WHEN** responde «1,234.5»
- **THEN** se guarda el número 1234,5

### Requirement: Lo que trae el enlace

Quien abre un enlace con respuestas debe (MUST) encontrarlas puestas, saber cuántas de cada página venían en él y poder cambiarlas. Lo que el formulario ya no admite no se debe (MUST NOT) tener en cuenta, ni impedir responder.

#### Scenario: Cambia una

- **GIVEN** un enlace con dos respuestas de la segunda página
- **WHEN** alguien llega a esa página
- **THEN** lee que dos respuestas venían en el enlace, y al cambiar una se envía lo que ha escrito

#### Scenario: Vuelve a abrir el mismo

- **GIVEN** alguien que ha cambiado una respuesta que venía en el enlace, y no ha terminado
- **WHEN** abre otra vez ese enlace
- **THEN** encuentra lo que escribió

#### Scenario: Abre otro distinto

- **GIVEN** alguien que empezó con el enlace de un sitio y escribió su nombre
- **WHEN** abre el de otro sitio
- **THEN** encuentra la respuesta del último, y su nombre como estaba

#### Scenario: Tiene que entrar

- **GIVEN** un formulario que pide la cuenta
- **WHEN** alguien abre un enlace con respuestas y entra
- **THEN** las encuentra puestas

#### Scenario: Una opción que ya no está

- **GIVEN** un enlace con una opción que se ha quitado del formulario
- **WHEN** alguien lo abre
- **THEN** la pregunta está sin responder, y el resto de lo que traía el enlace, puesto

### Requirement: Nadie espera por ser el primero

La primera vez que se pide un formulario después de arrancar el servidor no debe (MUST NOT) tardar mucho más que las siguientes.

#### Scenario: Recién actualizado

- **GIVEN** un servidor que acaba de arrancar
- **WHEN** alguien abre un formulario de cualquier tamaño
- **THEN** el servidor lo manda en menos de 200 ms

### Requirement: Para qué se piden los datos

Antes de responder se debe (MUST) leer para qué son los datos y cuánto tiempo se guardan, si el formulario lo dice. Al lado debe (MUST) haber un enlace a la página de protección de datos de la universidad, si la instalación tiene una. Se debe (MUST) leer también cuando para responder hay que entrar, y en la hoja en blanco.

#### Scenario: Antes de dar el correo

- **GIVEN** un formulario que dice para qué son sus datos, en una instalación con página de protección de datos
- **WHEN** alguien lo abre
- **THEN** lee para qué son y cuánto tiempo se guardan
- **AND** «Tus derechos sobre ellos» abre la página de la universidad en otra pestaña

#### Scenario: Hay que entrar para responder

- **GIVEN** un formulario así, que sólo se responde con la cuenta
- **WHEN** lo abre alguien que no ha entrado
- **THEN** lee para qué son los datos antes de entrar

#### Scenario: En la hoja

- **GIVEN** un formulario así
- **WHEN** quien lo gestiona lo imprime en blanco
- **THEN** en la hoja pone lo mismo, y la dirección de esa página escrita

#### Scenario: No lo dice

- **GIVEN** un formulario que no dice para qué son sus datos
- **WHEN** alguien lo abre
- **THEN** no hay ningún hueco, y la página de la universidad está sólo al pie

### Requirement: Responder con una cantidad de algo

Si un número es de algo, se debe (MUST) leer al lado del hueco, también con un lector de pantalla al llegar a él. Si quien responde lo escribe, se debe (MUST) aceptar igual.

#### Scenario: Con el símbolo del euro

- **GIVEN** una pregunta en euros que admite dos decimales
- **WHEN** alguien responde «1.200,5 €»
- **THEN** se guarda el número 1200,5

#### Scenario: De qué es el hueco, con un lector de pantalla

- **WHEN** alguien llega a ese hueco con un lector de pantalla
- **THEN** oye la pregunta y que es en euros

### Requirement: Leer y aceptar un texto

El texto que se acepta se debe (MUST) leer antes de su casilla. Si es largo puede (MAY) salir plegado, con un botón para leerlo entero. La casilla debe (MUST) empezar siempre vacía, también con un enlace que trae respuestas.

#### Scenario: Unas bases largas

- **GIVEN** un formulario con unas bases de una página
- **WHEN** alguien pulsa «Leer el texto entero»
- **THEN** las lee todas sin salir del formulario

#### Scenario: Un enlace que ya lo trae marcado

- **GIVEN** un enlace que da por aceptadas las bases
- **WHEN** alguien lo abre
- **THEN** la casilla está vacía

### Requirement: Aceptar lo que pone ahora

Si se publica otra versión del formulario, a quien lo tenía a medias se le debe (MUST) volver a pedir que acepte el texto cuando lo abre otra vez. Lo demás que había respondido debe (MUST) seguir.

#### Scenario: Cambian las bases

- **GIVEN** alguien que ha escrito su nombre y ha aceptado las bases, sin enviar
- **WHEN** se publican otras y vuelve a abrir el formulario
- **THEN** su nombre sigue escrito, lee las nuevas y la casilla está vacía

### Requirement: Lo que aparece con una cantidad

Lo que depende de una cantidad, una fecha o una hora debe (MUST) aparecer en cuanto lo que se ha escrito lo cumple, y desaparecer si deja de cumplirlo.

#### Scenario: Pasa de una cantidad

- **GIVEN** una pregunta que aparece si el viaje cuesta 300 € o más
- **WHEN** alguien cambia 299,99 por 300
- **THEN** la pregunta aparece, y se dice que hay una más

### Requirement: El límite de cada persona

Cuando un límite depende de otra respuesta, el error debe (MUST) decir la fecha, la hora o el número que le toca a esa persona, y debe (MUST) desaparecer también si lo que se corrige es la otra respuesta.

#### Scenario: Corregir la ida

- **GIVEN** alguien que ha puesto una vuelta anterior a la ida, y lee a partir de qué día puede volver
- **WHEN** cambia el día de ida por uno anterior
- **THEN** la vuelta está bien, sin tocarla

### Requirement: Saber que ahora hace falta

Una pregunta que pasa a ser obligatoria por lo que se ha respondido se debe (MUST) marcar al momento como las demás, también para quien usa un lector de pantalla. Cuando deja de serlo, no debe (MUST NOT) quedar ningún error suyo.

#### Scenario: Escribe el correo después del error

- **GIVEN** alguien que ha intentado enviar sin correo ni teléfono, y lee que le falta el teléfono
- **WHEN** escribe su correo
- **THEN** el error desaparece

### Requirement: Leer un aviso

Un aviso se debe (MUST) distinguir de los demás bloques sin depender del color, y al aparecer se debe (MUST) leer entero a quien usa un lector de pantalla. Quien ve uno que no deja enviar no debe (MUST NOT) poder pasar de página, y al intentarlo se le debe (MUST) llevar a él.

#### Scenario: Intenta seguir

- **GIVEN** alguien que ve «Así no se puede enviar» y no tiene nada más por corregir
- **WHEN** pulsa «Siguiente»
- **THEN** sigue en la misma página, con el foco en el aviso

#### Scenario: Cambia la respuesta

- **GIVEN** alguien a quien un aviso no le deja seguir
- **WHEN** cambia la respuesta de la que depende
- **THEN** el aviso desaparece y puede seguir

### Requirement: Sólo lo que se puede elegir

Quien responde sólo debe (MUST) ver las opciones que se ofrecen con lo que ha respondido. Si cambia la otra respuesta y lo que había elegido ya no se ofrece, la pregunta debe (MUST) quedar sin responder.

#### Scenario: Cambia de campus

- **GIVEN** alguien que ha elegido el campus norte y sus laboratorios
- **WHEN** elige el campus sur
- **THEN** ve los edificios del sur, sin ninguno marcado

#### Scenario: Vuelve al de antes

- **GIVEN** alguien que había elegido los laboratorios del campus norte y ha cambiado al sur
- **WHEN** vuelve a elegir el campus norte
- **THEN** los laboratorios siguen marcados

### Requirement: El resultado, al momento

Quien responde debe (MUST) ver el resultado de un cálculo en cuanto se puede saber, y su cambio cada vez que cambie una respuesta. No lo debe (MUST NOT) poder escribir, salvo que sea sólo una propuesta. Si se pasa de un límite de la pregunta, se debe (MUST) decir sin esperar a enviar.

#### Scenario: Cambia las noches

- **GIVEN** alguien que lee un importe de 181,50 € con 3 noches
- **WHEN** pone 4 noches
- **THEN** lee 242 € con sus céntimos, sin pulsar nada

#### Scenario: El importe se pasa

- **GIVEN** un cálculo que no puede ser mayor de 600 €
- **WHEN** sale 605 €
- **THEN** lee debajo cuál es el máximo, y no puede enviar

### Requirement: Cambiar lo que se propone

Lo que sólo se propone debe (MUST) salir ya escrito en su campo, y decir que se puede cambiar. Mientras nadie lo cambie, debe (MUST) seguir a las demás respuestas. Si alguien escribe otra cosa, se debe (MUST) quedar la suya, y debajo se debe (MUST) leer lo que salía, con un botón para volver a ello. En blanco, vuelve lo calculado.

#### Scenario: El hotel costó más

- **GIVEN** un importe propuesto de 181,50 €
- **WHEN** alguien escribe 200 y después cambia las noches
- **THEN** el importe sigue siendo 200, y debajo lee lo que sale ahora

#### Scenario: Volver a lo calculado

- **GIVEN** alguien que ha escrito otro importe
- **WHEN** pulsa «Usarlo»
- **THEN** en el campo está lo calculado, y vuelve a cambiar con las noches

### Requirement: Buscar en una lista larga

En una lista que se despliega con más de doce opciones, o de la que se eligen varias, se debe (MUST) poder escribir y ver sólo las opciones con esas palabras en su nombre o en su descripción. No deben (MUST NOT) importar las mayúsculas, las tildes ni el orden. «Otro» y «Ninguna de las anteriores» deben (MUST) salir siempre.

#### Scenario: Encontrar una asignatura

- **GIVEN** una lista de ochenta asignaturas, con «Álgebra lineal»
- **WHEN** alguien escribe «lineal algebra»
- **THEN** ve esa asignatura, y la elige sin recorrer las demás

#### Scenario: No está la suya

- **GIVEN** una lista con la opción «Otra»
- **WHEN** alguien escribe algo que no está
- **THEN** lee que no hay ninguna con eso, y puede elegir «Otra»

#### Scenario: Se va sin elegir

- **GIVEN** alguien que ha escrito una parte de un nombre
- **WHEN** pasa a la pregunta siguiente
- **THEN** si sólo puede ser una opción queda elegida, y si pueden ser varias el campo queda como estaba

### Requirement: Lo elegido a la vista

Si se eligen varias opciones de una lista que se despliega, las elegidas deben (MUST) verse siempre debajo del campo, con un botón para quitar cada una. Después de quitar una, el foco debe (MUST) pasar a la siguiente o al campo.

#### Scenario: Quitar una de tres

- **GIVEN** alguien que ha elegido tres asignaturas
- **WHEN** pulsa el botón de quitar de la segunda
- **THEN** quedan la primera y la tercera, sin abrir la lista

### Requirement: Elegir de la lista con el teclado

Una lista en la que se busca se debe (MUST) poder usar sin ratón: las flechas pasan por las opciones, Intro elige sin enviar el formulario y Escape cierra sin cambiar nada. Un lector de pantalla debe (MUST) decir cuántas opciones se han encontrado.

#### Scenario: Elegir la segunda

- **GIVEN** alguien que ha escrito «quim» y ve tres asignaturas
- **WHEN** pulsa la flecha hacia abajo y después Intro
- **THEN** queda elegida la segunda, y el formulario no se envía

### Requirement: Rellenar una tabla

En una tabla siempre debe (MUST) haber una fila para escribir, y se deben (MUST) poder añadir más hasta el máximo. Al añadir una, el foco debe (MUST) ir a su primera casilla. Si no cabe como tabla, cada fila debe (MUST) verse como una ficha con el nombre de cada dato, sin moverse a los lados.

#### Scenario: Desde un móvil

- **GIVEN** una tabla de cuatro columnas en una pantalla de 320 píxeles
- **WHEN** alguien añade una fila
- **THEN** ve «Gasto 2» con sus cuatro datos uno debajo de otro, y escribe en el primero

#### Scenario: Ya no caben más filas

- **GIVEN** una tabla con un máximo de tres filas
- **WHEN** alguien añade la tercera
- **THEN** el botón ya no está, y lee que no caben más

### Requirement: Quitar una fila

Cada fila se debe (MUST) poder quitar si hay más que el mínimo, y vaciar si no. La que tenía algo escrito se debe (MUST) poder recuperar en su sitio, con lo que tenía.

#### Scenario: Quitar la que no era

- **GIVEN** una tabla con tres gastos
- **WHEN** alguien quita el segundo y pulsa «Deshacer»
- **THEN** vuelve a estar el segundo, con lo que tenía

### Requirement: Lo que está mal en una tabla

Lo que está mal en una fila se debe (MUST) decir en su casilla, con las mismas palabras que en una pregunta de ese tipo. Lo que sólo falta no se debe (MUST NOT) decir hasta que se intenta seguir.

#### Scenario: Un importe que no es un número

- **GIVEN** alguien que ha escrito «cien» en el importe del segundo gasto
- **WHEN** pasa a la pregunta siguiente
- **THEN** lee en esa casilla que tiene que escribir un número

#### Scenario: Seguir con una casilla sin rellenar

- **GIVEN** un gasto sin concepto, que es obligatorio
- **WHEN** alguien pulsa «Siguiente»
- **THEN** no avanza, se dice cuántas casillas hay por corregir, y el enlace lleva a la primera

### Requirement: Leer lo que se calcula en cada fila

Lo que se calcula en una fila debe (MUST) verse en su casilla en cuanto se sabe, sin que se pueda escribir en ella. Si se pasa de sus límites, se debe (MUST) decir ahí mismo y no dejar enviar. Al añadir una fila, el foco debe (MUST) ir a la primera casilla que se rellena.

#### Scenario: Dos viajes y su total

- **GIVEN** una tabla de viajes que calcula el importe de cada uno, y debajo su suma
- **WHEN** alguien escribe 100 kilómetros en la primera fila y 50 en la segunda
- **THEN** lee 26 € en una y 13 € en la otra, y 39 € en el total

#### Scenario: Un viaje que se pasa

- **GIVEN** esa tabla, con un máximo de 200 € por viaje
- **WHEN** alguien escribe 1.000 kilómetros
- **THEN** lee en la casilla del importe cuál es el máximo, y no puede enviar

### Requirement: Descargar un documento

Los documentos de una pregunta o de un bloque deben (MUST) verse antes de responder, con lo que es cada uno, su tipo y lo que ocupa. Se descargan sin entrar con la cuenta, y nunca se abren dentro de la página.

#### Scenario: Un modelo para rellenar

- **GIVEN** una pregunta que pide una carta y da su modelo
- **WHEN** alguien pulsa «Modelo de carta de aceptación»
- **THEN** se descarga con el nombre de su fichero, y lo que había respondido sigue en la página

#### Scenario: Con una voz

- **GIVEN** una pregunta con un documento
- **WHEN** alguien pulsa «Escuchar»
- **THEN** la voz dice que se puede descargar y qué es

### Requirement: Ayuda que se abre donde hace falta

Una pregunta, un bloque o una página pueden tener más ayuda, que sale cerrada (RF-AYU-01). Quien responde debe (MUST) poder abrirla y cerrarla ahí mismo, también con el teclado, sin perder lo que ha respondido. En papel debe (MUST) salir entera.

#### Scenario: Una duda al responder

- **GIVEN** una pregunta con más ayuda, y otra respondida
- **WHEN** quien responde pulsa «Más ayuda»
- **THEN** lee el texto debajo de la pregunta, y lo respondido sigue ahí

#### Scenario: Una pregunta que no tiene más ayuda

- **WHEN** quien responde la ve
- **THEN** no hay nada que abrir

#### Scenario: Más ayuda en papel

- **WHEN** se imprime el formulario en blanco
- **THEN** la ayuda sale entera debajo de la pregunta

### Requirement: Rellenar un horario

Mientras se rellena un horario se debe (MUST) ver cuántas sesiones y cuántas horas salen, qué días no se cuentan y por qué, y todas las fechas si se piden. Lo que está mal se debe (MUST) decir en su casilla. En una pantalla de 320 píxeles, cada franja debe (MUST) ser una ficha.

#### Scenario: Los lunes de un curso

- **GIVEN** un horario donde no se cuenta Semana Santa
- **WHEN** alguien pone del 1 de marzo al 11 de abril, los lunes de 10:00 a 12:00
- **THEN** lee que son 4 sesiones y 8 horas, y qué dos lunes caen en Semana Santa

#### Scenario: Todavía no está entero

- **WHEN** alguien ha puesto las fechas y ninguna hora
- **THEN** lee que ahí saldrán los días, y no un cero

### Requirement: Lo que aparece no mueve a un lado lo demás

Al aparecer una pregunta, las que ya se veían no deben (MUST NOT) cambiar de sitio más que hacia abajo. Las que aparecen siempre a la vez, una detrás de otra, deben (MUST) poder ir en la misma línea si caben.

#### Scenario: El día y las horas

- **GIVEN** un formulario donde, al marcar «Sólo un día», aparecen el día y la hora, y detrás hay otra pregunta
- **WHEN** alguien lo marca en una pantalla ancha
- **THEN** el día y la hora salen en la misma línea, y la otra pregunta baja sin moverse a un lado

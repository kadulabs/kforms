# Requisitos

La única fuente de lo que tiene que hacer Kadu Forms. Los cambios citan los códigos.

Esta página recoge los requisitos de las **tres primeras etapas** y los que se están haciendo de la cuarta. La primera es crear un formulario, compartirlo, responderlo y ver las respuestas. La
segunda, todo lo que se espera de una herramienta de formularios: quién responde y cuándo, más tipos de pregunta, resultados y cuestionarios. La tercera, lo que hace falta para escribir una solicitud: datos que se
comprueban solos, reglas entre respuestas y cálculos. La cuarta, revisarla: quien la recibe la acepta o no, y quien la envió sabe en qué está. Los demás se añadirán cuando se empiece cada uno. Los códigos no cambian ni se vuelven a usar, y hay saltos entre ellos porque el resto todavía no está aquí.

## El recorrido

Lo que tiene que funcionar de principio a fin, y lo que siguen las pruebas:

1. Una persona técnica instala Kadu Forms, con el nombre y el logotipo de la universidad, y elige cómo se entra.
2. Alguien entra, crea un formulario, añade preguntas, lo prueba y lo publica.
3. Comparte la dirección.
4. Otra persona abre la dirección, sin tener cuenta. Rellena el formulario página a página, revisa lo que ha puesto, lo envía y ve un
   número.
5. Quien creó el formulario recibe un correo, ve las respuestas en una tabla, abre una y las descarga en una hoja de cálculo.

## Diseñar un formulario

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-DIS-01 | Editor visual con páginas, bloques y preguntas: añadir, cambiar, duplicar, mover y eliminar. Cada pregunta se ve como la verá quien responde | Imprescindible |
| RF-DIS-02 | El borrador se guarda solo, también sin conexión, con deshacer y rehacer | Imprescindible |
| RF-DIS-03 | Empezar con un formulario en blanco, con una copia de otro o con una definición guardada en un fichero | Imprescindible |
| RF-DIS-04 | Plantillas incluidas: encuestas de opinión, inscripciones, investigación, trámites y certificados. Se prueban antes de usarlas, y al publicar se dice si queda algo por rellenar | Base |
| RF-DIS-05 | Importar un formulario de un documento de Word o de un PDF: sus títulos, sus preguntas, sus opciones y sus escalas. Señala lo que no está claro, para revisarlo antes de crearlo | Base |
| RF-DIS-06 | La definición completa de un formulario se exporta y se importa como texto, y dice lo mismo que el editor | Imprescindible |
| RF-DIS-07 | Cada pregunta tiene un identificador que no cambia. Si se le cambia el nombre, todo lo que la usa sigue funcionando | Imprescindible |
| RF-DIS-10 | Cada formulario tiene su dirección, propuesta a partir del título. Se puede cambiar, y no puede repetir otra ni una reservada | Imprescindible |
| RF-DIS-11 | Ficha del formulario: título, resumen, descripción, responsable, a quién va dirigido y contacto | Imprescindible |
| RF-DIS-12 | Decir para qué son los datos que pide un formulario y cuánto tiempo se guardan. Se lee antes de responder, y al publicar se avisa si los pide y no lo dice | Base |
| RF-DIS-13 | Secciones que agrupan en la página de inicio los formularios de un mismo servicio. Las crea quien administra, que dice quién puede poner formularios en cada una | Base |
| RF-DIS-14 | Ofrecer otro formulario a quien ha enviado uno: al enviarlo, o cuando una solicitud está en un estado. Empieza con las respuestas que diga quien lo edita | Base |
| RF-DIS-16 | Texto con formato en descripciones, preguntas, ayudas y opciones: negrita, cursiva, subrayado, color, tamaño, listas y enlaces | Imprescindible |
| RF-DIS-17 | Imagen o vídeo en una pregunta o en un bloque, con lo que se ve o se dice para quien no puede verlo u oírlo | Imprescindible |
| RF-DIS-18 | Elegir si se numeran las preguntas y si quien responde ve los pasos que hay | Imprescindible |
| RF-DIS-19 | Aspecto propio de cada formulario: tema, colores, imagen de fondo, logotipo o imagen en la cabecera y distribución de la portada | Imprescindible |
| RF-DIS-21 | Formularios en varios idiomas: se traducen sus textos, cada persona lo ve en el suyo y todas las respuestas llegan juntas, con el idioma en que se respondió | Imprescindible |
| RF-DIS-24 | Comprobación antes de publicar. Dice qué está mal, lleva a cada problema y no deja publicar con errores. Avisa, sin impedirlo, si una pregunta parece pedir una contraseña | Imprescindible |
| RF-DIS-25 | Vista previa como la verá quien responde, en ordenador y en móvil | Imprescindible |
| RF-DIS-28 | Publicar crea una versión que no cambia nunca. El borrador se puede seguir cambiando sin afectarla, ni a las respuestas | Imprescindible |
| RF-DIS-29 | Ver las versiones que se han publicado: quién, cuándo, qué cambió y una nota de quien la publicó. Se puede recuperar cualquiera en el editor, sin publicarla | Base |
| RF-DIS-30 | Imprimir el formulario en blanco, para rellenarlo en papel. Dice en palabras lo que en la pantalla pasa solo: qué hay que responder, qué no es para todos y a qué pregunta se pasa | Base |
| RF-DIS-31 | Varias personas en un formulario: quien lo creó elige quién lo edita y quién sólo ve sus respuestas, persona a persona, por grupos, con un enlace que se puede anular o toda la universidad. Lo pueden editar a la vez | Base |
| RF-DIS-32 | Pasar un formulario a otra persona o a un grupo, que lo tiene que aceptar, sin que cambien su dirección ni sus respuestas | Base |
| RF-DIS-33 | Compartir un formulario como plantilla, con un enlace que se puede anular: quien lo abre se hace una copia, sin respuestas ni ajustes. Si no lo respondía nadie, la copia tampoco | Base |
| RF-DIS-36 | Colecciones: cada persona agrupa como quiera los formularios de su lista, y uno puede estar en varias. Sólo las ve quien las hace. Se crean, se renombran, se copian y se eliminan, sin eliminar ningún formulario | Base |
| RF-DIS-37 | Papelera: un formulario eliminado se puede recuperar. Al borrarlo del todo se borran también sus respuestas, y antes se dice cuántas son. La instalación puede impedir que se eliminen formularios con respuestas | Base |
| RF-DIS-38 | Elegir si el formulario sale en la página de inicio de la universidad. Al principio, no | Imprescindible |

## Compartir

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-COM-01 | Copiar la dirección del formulario, también en una versión corta | Base |
| RF-COM-02 | Código QR que se descarga como imagen | Base |
| RF-COM-03 | Código para poner el formulario dentro de otra web | Base |
| RF-COM-04 | Invitar por correo a una lista de personas, y ver quién ha respondido y quién no; o sólo cuántas, si las respuestas son anónimas | Base |
| RF-COM-05 | Enviar un recordatorio sólo a quien no ha respondido | Base |
| RF-COM-06 | Enlaces con respuestas ya puestas, distintos para cada grupo de destinatarios | Base |
| RF-COM-07 | Modo presentación: el formulario a pantalla completa, con su código QR y su dirección corta, y los resultados al momento | Base |

## Preguntas

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-CAM-01 | Texto corto y largo, número, importe, porcentaje, fecha, hora, correo, teléfono y dirección web | Imprescindible |
| RF-CAM-03 | Una opción, a la vista o en un desplegable; varias opciones; y sí o no. Cada opción puede llevar una descripción, y puede haber «Otro» | Imprescindible |
| RF-CAM-04 | En las preguntas con opciones: orden aleatorio, imagen en cada opción, número de respuestas que se pueden marcar, y opciones del tipo «Todas» o «Ninguna de las anteriores» | Imprescindible |
| RF-CAM-05 | Valoración con estrellas, números u otros símbolos: de 2 a 10 niveles, con un texto en cada extremo | Imprescindible |
| RF-CAM-06 | Ordenar una lista de opciones por preferencia, arrastrando o con botones | Imprescindible |
| RF-CAM-07 | Escala por filas (Likert): varios enunciados que se responden con las mismas opciones | Imprescindible |
| RF-CAM-08 | Recomendación de 0 a 10 (NPS), con un texto en cada extremo | Imprescindible |
| RF-CAM-09 | Identificadores comprobados de verdad, y no sólo su formato: DNI y NIE, cuenta bancaria y código postal | Base |
| RF-CAM-12 | Elegir muchas opciones de una lista larga, con un buscador y lo elegido a la vista | Base |
| RF-CAM-13 | Tabla de filas: varias respuestas con los mismos datos, y las filas que hagan falta, con un mínimo y un máximo. Cada columna es de un tipo y se comprueba como una pregunta | Base |
| RF-CAM-15 | Horario periódico: las mismas horas cada semana, de un día a otro. Las fechas salen solas, sin los días que no se cuentan, y se dice cuáles son y por qué | Base |
| RF-CAM-16 | Baremo de méritos: cada uno con sus puntos, según lo que es y de qué año, y un máximo por cada clase. La suma sale al momento, y la comprueba la unidad | Base |
| RF-CAM-17 | Fichero adjunto: uno o varios, de los tipos que se digan | Imprescindible |
| RF-CAM-18 | Aceptar un texto que se puede leer entero, como las bases de una convocatoria o una autorización. Siempre se sabe qué texto aceptó cada persona | Base |
| RF-CAM-19 | Un resultado calculado, que no se rellena, y textos que sólo se leen | Base |
| RF-CAM-20 | Restricciones de cada pregunta: si es obligatoria, siempre o según otra respuesta, su longitud, su mínimo y su máximo, fijos, según otra respuesta o según el día, y cómo es un texto: sólo cifras, o con qué empieza, acaba o lo que lleva. Con un mensaje propio | Imprescindible |
| RF-CAM-21 | Texto de ayuda bajo cada pregunta, que explica sus límites antes de que haya un error | Imprescindible |
| RF-AYU-01 | Ayuda que se abre en cada pregunta, bloque o página sin salir del formulario: aclaraciones, casos dudosos, preguntas frecuentes y normas | Base |
| RF-AYU-04 | Preguntar una duda a la unidad sin salir del formulario. Llega con su contexto: versión, página y pregunta | Base |
| RF-AYU-05 | Quien pregunta decide si envía también lo que ha respondido en esa página. Si no dice nada, no | Base |
| RF-AYU-07 | La respuesta llega por correo, a «Mis envíos» y a la propia pregunta | Base |
| RF-CAM-22 | Fórmulas matemáticas en preguntas y opciones, con un teclado de símbolos | Imprescindible |
| RF-CAM-24 | Plazas limitadas en cada opción, como los turnos de un taller. Quien responde ve cuántas quedan, y lo que se llena ya no se puede elegir | Base |

## Cuestionarios

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-CUE-01 | Convertir un formulario en un cuestionario: puntos en cada pregunta, y su respuesta o sus respuestas correctas. Nada de eso llega a quien responde, salvo los puntos | Base |
| RF-CUE-02 | Calcular la nota al enviar. Cada pregunta puede dar sólo una parte de sus puntos. Lo que no se puede corregir solo queda por corregir | Base |
| RF-CUE-03 | Un mensaje propio al elegir cada opción, y una explicación de la respuesta correcta | Base |
| RF-CUE-04 | Quien creó el cuestionario elige qué ve al enviar quien responde: nada, su nota, sus aciertos o todo | Base |
| RF-CUE-05 | Modo práctica: quien responde comprueba cada pregunta antes de enviar, y puede cambiarla | Base |
| RF-CUE-06 | Corregir las respuestas de una persona, o las de todas a una pregunta sin ver de quién es cada una: poner los puntos de lo que no se corrige solo, cambiar los demás, dejar un comentario en cada una o en el conjunto, y dar por buena para todas las personas una respuesta que nadie había pensado | Base |
| RF-CUE-07 | Publicar las notas de una persona, de varias o de todas, y decírselo por correo. Hasta entonces no las ven, y se pueden volver a ocultar. Quien respondió sin cuenta lee la suya con un enlace que sólo recibe esa persona | Base |
| RF-CUE-08 | Resumen de un cuestionario: la nota media, cómo se reparten las notas, cuántas personas aciertan cada pregunta y cuál es la respuesta correcta | Base |
| RF-CUE-09 | La descarga de un cuestionario lleva los puntos y los comentarios de cada pregunta, y la nota | Base |
| RF-CUE-11 | Tapar las notas de la tabla en la pantalla de quien corrige, para que no las lea quien esté al lado. Al presentar un cuestionario se tapan solas | Base |
| RF-CUE-12 | Presentar un cuestionario: los resultados empiezan ocultos, y la respuesta correcta sólo se ve cuando la pide quien presenta | Base |
| RF-CUE-13 | Publicar, con los resultados de un cuestionario, el reparto de las notas, los aciertos de cada pregunta y cuál es la correcta, sin que se pueda saber la nota de nadie | Base |
| RF-CUE-14 | Al cambiar una respuesta correcta, elegir si lo que ya se ha respondido se corrige otra vez, sabiendo cuántas notas suben y cuántas bajan. Los puntos que ha puesto una persona no cambian, y a quien le cambia la nota se le puede decir por correo | Base |

## Solicitudes

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-FLU-01 | Convertir un formulario en una solicitud. Cada envío está en un estado, con unos que sirven sin configurar nada: recibida, en revisión, por corregir, y aceptada o denegada | Base |
| RF-FLU-02 | Poner otro nombre a los estados de una solicitud, o tener varios de un tipo, como «concedida» y «concedida en parte», y decir qué significa cada uno | Base |
| RF-FLU-03 | Para denegar una solicitud hay que explicar el motivo. Para pasar a un estado se puede exigir, además, haber rellenado preguntas de la unidad | Base |
| RF-FLU-04 | Al aceptar o denegar una solicitud, avisar por correo a quien la envió, sin decir en el correo qué se ha decidido. Quien la envió sin que se sepa quién es lo ve con un enlace que sale al enviarla | Base |
| RF-FLU-07 | Al corregir una solicitud, vuelve a estar en revisión y entre las que faltan por revisar | Base |
| RF-FLU-08 | Cada cambio de estado queda apuntado, con quién lo hizo, cuándo y su comentario. El comentario lo puede leer, o no, quien envió la solicitud | Base |
| RF-FLU-09 | Retirar una solicitud que se ha enviado, mientras no esté resuelta y si el formulario lo permite | Base |
| RF-COR-01 | Un formulario puede recibir solicitudes en una dirección de correo. Cada correo nuevo es un envío más, que se tramita junto a los demás | Base |
| RF-COR-02 | Elegir en sus ajustes si las recibe, y a qué pregunta va cada parte del correo | Base |
| RF-COR-03 | Guardar el correo original, y como respuesta sólo lo que se ha escrito esa vez, sin citas ni firmas | Base |
| RF-COR-04 | Las respuestas automáticas, los correos devueltos y los boletines no crean envíos. Quedan en una lista de descartados, de la que se pueden sacar | Base |
| RF-COR-11 | A quien escribe le llega un correo con el número de su solicitud y el enlace para saber en qué está | Base |
| RF-COR-12 | Ver en cada solicitud todo lo que se han escrito la unidad y quien la envió, y aparte las notas internas | Base |
| RF-COR-13 | Escribir desde una solicitud a quien la envió, también con textos que la unidad tiene guardados. Le llega por correo, y lo lee también en la página de su solicitud | Base |
| RF-COR-15 | Lo que contesta, desde su página o al correo, vuelve a su solicitud, y se sabe cuáles esperan una contestación | Base |
| RF-COR-16 | Ver qué otras solicitudes ha enviado la misma persona, y juntar dos que son lo mismo | Base |
| RF-GES-01 | Ver en una página las que faltan por revisar en todos los formularios de cada persona, primero las que llevan más tiempo esperando | Base |
| RF-GES-03 | Ver sólo las que están en un estado, y ordenarlas por él | Base |
| RF-GES-12 | Revisar una solicitud en una sola pantalla: lo que se respondió, lo que se ha hecho y qué hacer con ella | Base |
| RF-GES-13 | Pasar a la siguiente por revisar sin volver a la tabla | Base |
| RF-GES-14 | Avisar si otra persona la ha cambiado mientras se revisaba, sin perder ni pisar nada | Base |
| RF-GES-16 | Repartir las respuestas: una persona o un grupo ve sólo las que tienen alguna de unas opciones en una pregunta, y todo lo demás es como si no existiera | Base |
| RF-GES-19 | Pedir a quien envió una solicitud que la corrija, diciendo junto a cada respuesta qué hay que corregir, todo de una vez y con un plazo | Base |
| RF-GES-20 | Cuando la ha corregido, ver lo que ponía antes y lo que pone ahora en cada respuesta que ha cambiado | Base |
| RF-GES-21 | Si no la corrige, darle más días, dejar de pedírselo o resolverla sin esperar | Base |
| RF-GES-22 | Corregir un dato de una solicitud en el lugar de quien la envió, diciendo por qué. Lo lee quien la envió, queda quién lo hizo, y se puede volver a poner lo que había | Base |
| RF-VIS-01 | Un formulario puede tener preguntas que no rellena quien responde, sino la unidad, en cada envío que llega. De cada una se elige si quien respondió lee su respuesta | Base |
| RF-VIS-02 | Las preguntas de la unidad no llegan nunca a quien responde, por ningún sitio. Si lee una respuesta, sólo lee eso | Base |
| RF-VIS-03 | Una pregunta de la unidad puede ser sólo de algunos estados de una solicitud: el importe, si se concede. Quien la envió no la lee en los demás | Base |
| RF-VIS-04 | Lo que tiene que rellenar la unidad no impide enviar a quien responde | Base |
| RF-AVI-06 | En la cabecera de todas las páginas se ve cuántas faltan, con las dudas sin responder, sin depender del correo | Base |
| RF-AUD-02 | Al corregir una solicitud se guarda lo que ponía antes, también los ficheros | Base |
| RF-AUD-03 | Quien la envió ve en qué está, desde cuándo y lo que se le ha dicho, sin lo interno ni el nombre de quien la revisa | Base |

## Documentos

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-DOC-01 | Añadir de una vez un resguardo ya escrito, con el número, la fecha y todo lo respondido, que se puede cambiar como cualquier documento | Base |
| RF-DOC-02 | Un formulario puede escribir uno o varios documentos con lo que responde cada persona, como un resguardo o un certificado, para leerlos, imprimirlos o guardarlos en PDF | Base |
| RF-DOC-03 | Cada documento se escribe en el editor, en una hoja, con listas y formato y con los datos puestos en su sitio | Base |
| RF-DOC-04 | Elegir cómo se escribe cada dato: una fecha en cifras o con el día de la semana, un importe en letra, unas opciones con sus casillas o un nombre en mayúsculas | Base |
| RF-DOC-05 | Una frase de un documento puede salir sólo con algunas respuestas, como «tiene que pedir el visado» si el país es otro | Base |
| RF-DOC-06 | Traer el texto de un documento que ya se tiene, en Word o en PDF, con los datos puestos en sus huecos donde esté claro y con los demás huecos señalados | Base |
| RF-DOC-07 | Ver cada documento como quedará mientras se escribe, con datos inventados o con los de una respuesta que ya ha llegado | Base |
| RF-DOC-08 | Los documentos llevan la identidad de la universidad | Base |
| RF-DOC-10 | Elegir quién lee cada documento: sólo la unidad, o también quien respondió, y en qué estados de su solicitud | Base |

## Ficheros

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-ADJ-01 | Adjuntar uno o varios ficheros, con tipos y tamaño limitados y explicados | Imprescindible |
| RF-ADJ-03 | Dar a descargar documentos junto a una pregunta o en un bloque, como un modelo que hay que rellenar | Base |
| RF-ADJ-04 | Análisis de virus de todo lo que se sube | Imprescindible |
| RF-ADJ-05 | Un fichero sólo lo abre quien puede ver el envío | Imprescindible |

## Condiciones

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-LOG-02 | Hacer obligatoria una pregunta sólo con algunas respuestas a otras | Base |
| RF-LOG-03 | Condiciones sobre varias respuestas, combinadas con «y» o con «o»: una opción elegida, una cantidad, una fecha o una hora entre unos límites, y que algo esté respondido o no | Base |
| RF-LOG-05 | Desde una pregunta, elegir qué aparece con cada respuesta: otras preguntas, bloques o páginas | Imprescindible |
| RF-LOG-06 | Ir a una página posterior, o terminar el formulario, según una respuesta o al acabar una página | Imprescindible |
| RF-LOG-07 | Comparar respuestas entre sí: que una fecha, una hora o un número no sea menor o mayor que lo respondido en otra pregunta, o que una fecha no sea anterior o posterior al día en que se responde, con un margen de días o de minutos y un mensaje propio | Base |
| RF-LOG-08 | Avisar según lo que se ha respondido, y no dejar seguir cuando así no se puede enviar | Base |
| RF-LOG-09 | Lo que no aparece no se comprueba ni se envía | Imprescindible |
| RF-LOG-10 | Ofrecer unas opciones u otras según lo respondido en otra pregunta, como sólo los edificios del campus elegido | Base |

## Cálculos

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-CAL-01 | Preguntas que se calculan con otras respuestas, y cambian al momento | Base |
| RF-CAL-02 | Funciones para números, fechas, horas y textos, para sumar o contar las filas de una tabla, y según lo que se responda. Una columna de una tabla se puede calcular con las demás de su fila | Base |
| RF-CAL-03 | Probar una fórmula en el editor con respuestas de ejemplo | Base |
| RF-CAL-04 | Un resultado que es sólo una propuesta y se puede cambiar. Si se cambia, se dice y se puede volver a lo calculado | Base |
| RF-CAL-05 | El servidor repite el cálculo al recibir una respuesta: el resultado no se puede falsear | Base |
| RF-CAL-06 | Una fórmula sólo puede calcular: no puede leer nada más, ni hacer que la aplicación espere | Base |

## Responder

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-CUM-02 | Responder sin tener cuenta, si el formulario lo permite: basta con la dirección | Imprescindible |
| RF-CUM-03 | Elegir quién puede responder: cualquiera que tenga la dirección, quien entre con su cuenta, o sólo las personas y grupos que se indiquen | Imprescindible |
| RF-CUM-04 | A quien no puede responder un formulario no se le ofrece en la página de inicio | Imprescindible |
| RF-CUM-05 | Una sola respuesta por persona, si el formulario lo pide | Imprescindible |
| RF-CUM-06 | Respuestas anónimas también cuando se entra con la cuenta: no se guarda quién responde, se le dice antes de empezar, y se puede seguir limitando a una por persona | Imprescindible |
| RF-CUM-07 | Dejar de aceptar respuestas en cualquier momento y volver a aceptarlas, o abrir y cerrar en una fecha y hora | Imprescindible |
| RF-CUM-08 | Fuera de plazo no se puede enviar, y se explica con un mensaje que puede ser propio | Imprescindible |
| RF-CUM-09 | Tiempo máximo para responder, a la vista. Al agotarse se envía lo respondido hasta entonces | Imprescindible |
| RF-CUM-10 | Rellenar por pasos, con el progreso a la vista, y volver atrás sin perder nada | Imprescindible |
| RF-CUM-11 | Lo respondido se guarda en el navegador, para seguir más tarde | Imprescindible |
| RF-CUM-12 | Cada error aparece junto a su pregunta al salir de ella. Al avanzar, un resumen lleva a cada uno | Imprescindible |
| RF-CUM-14 | Preguntas en orden aleatorio: las de los bloques que se digan, menos las que se fijen | Imprescindible |
| RF-CUM-15 | Ayudas de lectura: escuchar el texto, agrandarlo, separar más las letras, cambiar el fondo y seguirlo línea a línea | Imprescindible |
| RF-CUM-16 | Revisión final de todas las respuestas, con la forma de cambiar cada parte | Imprescindible |
| RF-CUM-17 | Al enviar, un número, con la fecha y la hora del servidor | Imprescindible |
| RF-CUM-18 | Repetir un envío por un fallo de conexión no crea otra respuesta | Imprescindible |
| RF-CUM-19 | Mensaje final propio, y ofrecer o no enviar otra respuesta | Imprescindible |
| RF-CUM-20 | Al terminar, guardar o imprimir en PDF lo respondido y recibir una copia por correo | Imprescindible |
| RF-POR-02 | «Mis envíos»: lo que cada persona ha enviado con su cuenta, menos lo anónimo | Imprescindible |
| RF-POR-08 | Volver a abrir un envío propio para leer e imprimir lo respondido, con las preguntas como estaban | Imprescindible |
| RF-POR-09 | Empezar otro envío con las respuestas de uno que ya se ha hecho | Base |
| RF-POR-11 | Descargar todo lo que una persona ha enviado con su cuenta: una hoja de cálculo, los datos en JSON y los ficheros que adjuntó | Base |
| RF-POR-12 | La página de cada sección, con su dirección, para qué es, a quién escribir y todos sus formularios | Base |
| RF-POR-13 | Un formulario que no responde nadie: la unidad escribe los datos de cada persona en una hoja de cálculo, o uno a uno, y cada una lee sólo los suyos | Base |
| RF-POR-14 | Desde lo que se ha enviado, empezar el formulario que va después con los datos ya puestos. Los dos envíos quedan unidos, menos si uno no lleva nombre | Base |
| RF-AVI-13 | Avisar por correo a cada persona de lo que se ha añadido para ella, con un enlace que también abre quien no tiene cuenta, y ver a quién no se ha podido avisar | Base |
| RF-CUM-21 | Cambiar lo enviado mientras el formulario reciba respuestas, si quien lo creó lo permite | Imprescindible |
| RF-CUM-26 | Frenar las respuestas automáticas y los abusos en los formularios abiertos, sin pedir datos personales | Imprescindible |
| RF-AVI-01 | Copia por correo al enviar, si el formulario lo pide: número, fecha y hora, y lo respondido | Imprescindible |

## Ver las respuestas

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-GES-02 | Tabla con una fila por respuesta, con las columnas que elija cada persona | Imprescindible |
| RF-GES-03 | Buscar, y ordenar por cualquier columna | Imprescindible |
| RF-GES-08 | Descargar las respuestas en hoja de cálculo, CSV o JSON. En la hoja de cálculo, cada tabla tiene su propia hoja | Imprescindible |
| RF-GES-09 | La descarga incluye cuándo se empezó y cuándo se envió cada respuesta, quién la envió (si no es anónima) y el idioma | Base |
| RF-GES-11 | Rellenar lo de la unidad en muchas respuestas a la vez con una hoja de cálculo. Antes de guardar se ve qué va a cambiar | Base |
| RF-GES-15 | Escribir notas internas en una respuesta. Las leen las personas que ven las respuestas, y nunca quien la envió | Base |
| RF-GES-23 | Imprimir una respuesta entera, o guardarla en PDF | Base |
| RF-GES-27 | Eliminar una respuesta o una duda, o todas las de un formulario, con confirmación y dejando registro de quién lo hizo. La instalación puede impedirlo | Base |
| RF-FAL-01 | Decir que se espera una respuesta de cada opción de una pregunta, como un grupo o una asignatura. Se puede admitir sólo una de cada | Base |
| RF-FAL-04 | Ver cuáles han llegado y cuáles faltan, juntas por la respuesta de la que dependen, y buscar entre ellas | Base |
| RF-FAL-05 | Decir que una no hace falta, y por qué. Se puede deshacer | Base |
| RF-FAL-06 | Avisar de las respuestas que dicen algo que no está en la lista | Base |
| RF-FAL-07 | Descargar la lista en hoja de cálculo, con lo que ha llegado y lo que falta | Base |
| RF-FAL-08 | Recordar por correo lo que falta a quien se encarga: un solo correo por persona con todo lo suyo, después de verlo | Base |
| RF-FAL-09 | Cada cosa que falta lleva en el correo un enlace que abre el formulario con esa opción ya elegida | Base |
| RF-FAL-12 | Cada persona ve en «Mis envíos» lo que le falta por enviar, aunque no lea el correo | Base |
| RF-FAL-13 | Apuntar quién se encarga de cada una, a mano o pegando una lista, y ver las que no son de nadie | Base |
| RF-AYU-08 | Saber cuántas veces ha resuelto la duda cada ayuda y cuántas no, sin saber quién lo ha dicho | Base |
| RF-AYU-09 | Ver las dudas de un formulario juntas por pregunta, al lado de la ayuda que ya tiene | Base |
| RF-AYU-10 | Responder lo mismo a varias personas a la vez | Base |
| RF-AYU-11 | Añadir la respuesta a la ayuda de la pregunta, y publicar sólo la ayuda: nada más del formulario cambia, y quien lo está respondiendo no lo nota | Base |
| RF-AYU-12 | Ver cada cambio de la ayuda, con lo que decía antes, y deshacerlo sin tocar lo que se ha publicado después. Cada respuesta dice con qué versión se rellenó | Base |
| RF-AVI-04 | Avisar por correo de las dudas nuevas a quien quiera saberlo, sin decir qué preguntan | Base |
| RF-PAN-01 | Todo formulario tiene un resumen de sus respuestas sin configurar nada, a partir de sus preguntas | Base |
| RF-PAN-02 | Cada tipo de pregunta se resume a su manera: media de las valoraciones, índice de recomendación, posición media al ordenar, una barra por fila en las escalas y la lista de respuestas en los textos | Base |
| RF-PAN-03 | Cuándo han llegado y, en una solicitud, cuántas hay en cada estado, cuántos días laborables se tarda en resolverlas y cuántas se resuelven según llegan | Base |
| RF-PAN-04 | Cuánto se suele tardar en responder | Base |
| RF-PAN-05 | Comparar en el resumen lo que dice cada grupo de personas, según lo que han respondido a otra pregunta | Base |
| RF-PAN-06 | Contar en el resumen sólo las respuestas de unas fechas, o las que tienen unas opciones, pulsándolas en los gráficos | Base |
| RF-PAN-07 | Elegir qué gráficos del resumen se ven primero, en qué orden, en qué apartados y según qué se compara cada uno | Base |
| RF-PAN-08 | Que una persona o un grupo vea sólo el resumen, sin abrir ninguna respuesta ni leer lo que alguien ha escrito | Base |
| RF-PAN-11 | Imprimir el resumen o guardarlo en PDF | Base |
| RF-PAN-13 | Publicar los resultados en una dirección que se ve sin cuenta, también dentro de otra web. Se elige qué preguntas se ven, y se pueden actualizar y retirar | Base |
| RF-PAN-14 | Lo publicado no contiene datos personales: ni textos ni ficheros, y donde hay menos de tres respuestas no se dice cuántas, ni nada con lo que se puedan calcular | Base |
| RF-AVI-05 | Elegir en cada formulario si se avisa por correo de cada respuesta, y a quién | Imprescindible |
| RF-POR-04 | Una página con los formularios que una persona ha creado o puede ver, para editarlos, abrirlos o ver sus respuestas | Imprescindible |

## Entrar y configurar

| Requisito | Qué | Prioridad |
|---|---|---|
| RF-CUM-01 | Entrar con la cuenta de la universidad | Imprescindible |
| RF-ADM-04 | Entrar con usuario y contraseña, en lugar de la cuenta de la universidad o además de ella | Imprescindible |
| RF-ADM-05 | Decidir quién puede crear formularios, con un grupo del inicio de sesión | Imprescindible |
| RF-ADM-06 | Decidir quién ve las respuestas de cada formulario. Al principio, quien lo crea | Imprescindible |
| RF-ADM-01 | Identidad de la universidad: nombre, logotipo, colores, dirección, remitente de los correos y enlaces a sus páginas de protección de datos, accesibilidad y aviso legal | Imprescindible |
| RF-ADM-11 | La página de inicio y «Mis envíos» en varios idiomas. Cada instalación elige cuáles | Base |
| RF-ADM-03 | Conexión con el inicio de sesión de la universidad y con su servidor de correo | Imprescindible |
| RF-ADM-10 | Avisar, sin cuenta, de un formulario que parece un engaño. Quien administra los formularios mira qué dicen, qué pregunta y de quién es, sin ver ninguna respuesta. Lo puede suspender mientras lo revisa, volver a abrirlo o dejarlo cerrado, y decir a quien lo creó por qué | Base |

## En todo

| Requisito | Qué | Prioridad |
|---|---|---|
| RNF-01 | Un solo comando lo instala, y otro lo actualiza sin perder formularios ni respuestas | Imprescindible |
| RNF-02 | Ponerlo a nombre de otra universidad no exige cambiar el código | Imprescindible |
| RNF-03 | Todo lo que comprueba el navegador lo vuelve a comprobar el servidor | Imprescindible |
| RNF-04 | El recorrido se puede hacer sólo con el teclado, con un lector de pantalla y en el móvil. El objetivo es el nivel AA de las [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Imprescindible |
| RNF-05 | Las respuestas de las personas nunca aparecen en registros, métricas ni errores | Imprescindible |
| RNF-06 | Los tipos de pregunta nuevos se añaden como piezas, sin cambiar lo demás | Imprescindible |
| RNF-07 | Hay una instalación de prueba con ejemplos, que no se conecta con nada | Imprescindible |

Prioridades: *imprescindible*, lo que no puede faltar para recorrerlo de principio a fin; y *base*, lo que lo completa.

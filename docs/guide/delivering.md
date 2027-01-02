# Repartir algo a cada persona

Los certificados de un curso, las calificaciones de un tribunal, una carta a cada becario: los datos ya los tienes tú, y nadie tiene que rellenar nada. Escribes una fila por persona en una hoja de cálculo, y cada una recibe un correo con un enlace y lee sólo lo suyo.

## Prepararlo

Si son los certificados de un curso, usa [la plantilla](editor.md#con-una-plantilla) **Certificado de un curso**: ya trae las preguntas y el documento, y no lo responde nadie. Cambia lo que está entre corchetes, y a publicar. Te vale para todos tus cursos, porque el nombre del curso es un dato más.

![La plantilla de certificado, antes de usarla: el título que va a tener, el botón para usarla y el certificado como lo lee una persona, con sus datos ya puestos](../images/certificate.png)

Para lo demás:

1. Crea un formulario con una pregunta por cada dato: el nombre, las horas, la fecha… Son las columnas que tendrá la hoja.
2. Si cada persona tiene que llevarse un papel, [escríbelo en **Documentos**](letters.md) con esos datos puestos.
3. En **Ajustes**, en **Quién puede responder**, elige **Nadie: lo rellena la unidad**.
4. [Publícalo](publishing.md).

Con esa opción no cuentan los demás ajustes de quien responde: ni las fechas, ni el tiempo máximo, ni el mensaje al terminar.

## Escribir los datos de cada persona

En **Respuestas**, pulsa **Añadir** y elige **Desde una hoja de cálculo**. También se llega desde **Ajustes**.

1. Descarga la hoja. Trae una columna por pregunta y lo que ya hayas añadido.
2. Ábrela con Excel, LibreOffice o Google Sheets, escribe una fila por persona y guárdala como `.xlsx`.
3. Elígela, o suéltala en la página.
4. Mira qué va a leer cada persona, y pulsa **Añadir y avisar**. Hasta entonces no se guarda nada ni sale ningún correo.

![La página para añadir desde una hoja de cálculo, con sus tres pasos. Debajo, las cuatro personas de la hoja, con el nombre, las horas y el último día de cada una, y la casilla para avisarles por correo](../images/deliver.png)

- **El correo dice de quién es cada fila.** Tiene que ser con el que esa persona entra en Kadu Forms. Puede repetirse: quien ha hecho dos cursos tiene dos filas.
- **También vale tu propia hoja,** si tiene una columna **Correo** y las demás se titulan como las preguntas. Las que no conoce no las lee.
- **El número déjalo en blanco.** Se lo pone Kadu Forms al guardar.
- **Si algo está mal, no se guarda nada.** La página te dice en qué fila está y qué le pasa: lo corriges en la hoja y la eliges otra vez.
- **Subir la misma hoja dos veces no repite nada.** Así puedes añadir al final a quien faltaba, y volver a subirla entera.

Caben 20.000 filas en cada hoja. Los ficheros, las tablas, los horarios y las preguntas de ordenar no se pueden escribir en ella: la página te dice cuáles se quedan en blanco.

### Una a una

Para una sola persona no hace falta la hoja. En **Respuestas**, pulsa **Añadir** y elige **A una persona**: escribe su correo y sus datos, y pulsa **Añadir y avisar**. Aquí sí se pueden rellenar las tablas, los horarios y las preguntas de ordenar.

![La página para añadir a una persona: su correo, su nombre, las horas, el último día y la casilla para avisarle por correo](../images/deliver-one.png)

Lo que adjuntaría o aceptaría la propia persona se queda en blanco.

### Corregir o quitar

- **Para corregir una,** ábrela en **Respuestas** y pulsa **Cambiar**. Al guardar, su persona lee ya lo nuevo.
- **Para corregir muchas,** descarga la hoja, cambia lo que esté mal sin tocar el **Número**, y súbela. Una casilla en blanco no borra lo que haya: eso se hace con **Cambiar**.
- **Si el correo estaba mal,** cámbialo también con **Cambiar**. El enlace que se hubiera enviado al otro deja de servir. Se puede hacer hasta que alguien entre con ese correo; desde entonces es suya, y hay que [eliminarla](submissions.md#eliminarlas) y añadir otra.

### Si alguien no ha entrado nunca

La página te dice cuántas de esas personas no han entrado todavía en Kadu Forms. No pasa nada: lo leerán con el enlace del aviso, o la primera vez que entren con ese correo. Pero si esperabas que estuvieran todas, repasa los correos. Si uno está mal escrito, el aviso le puede llegar a otra persona, y leerá lo que pone.

## Avisar por correo

Con **Avisar por correo** marcado, al guardar le llega un correo a cada persona nueva. Pone de qué formulario es y que hay algo para ella, pero no qué es: cualquiera puede estar mirando un buzón.

- **Quien tiene cuenta** entra con ella y lo lee.
- **Quien no la tiene** lo lee con su enlace, que es sólo suyo.
- **Si alguien contesta al correo,** le llega al contacto del formulario. Si no tiene ninguno, te llega a ti.

Si cambias lo que ya estaba, no se avisa otra vez. Y si prefieres decírselo tú, quita la marca y dales la dirección del formulario.

**Para avisar más tarde,** guárdalo sin la marca y repásalo con calma. Encima de la tabla de **Respuestas** queda un botón, como **Enviar 12 avisos**, que los envía todos. Y al abrir la de una persona puedes avisarle sólo a ella, también otra vez si te dice que no le ha llegado: el enlace es el mismo.

Cada día puedes avisar a 2000 personas como mucho, contando las que [invitas a responder](inviting.md). Quien administra Kadu Forms puede haber puesto otro máximo. Si en la hoja hay más, la casilla no se puede marcar: deja las que sobran para mañana.

### Si un aviso no llega

Encima de la tabla de **Respuestas** pone a quién no se ha podido avisar y por qué: esa dirección no existe, su buzón está lleno o su servidor de correo no lo acepta. Al abrir la de cada persona lees también cuándo se le avisó.

- **Si la dirección estaba mal,** pulsa en ella para abrir esa respuesta, [cámbiala](#corregir-o-quitar) y avisa a la buena.
- **Si tenía el buzón lleno,** pulsa **Volver a intentarlo** otro día.
- **Si se lo has dicho tú,** pulsa **Descartar**, y deja de salir.

Algunos servidores aceptan el correo y lo devuelven después, o lo dejan en la carpeta del correo no deseado. Eso no se ve aquí.

## Cómo lo lee cada persona

Cada persona abre el enlace del aviso, o entra con su cuenta en la dirección del formulario, que está en **Compartir** y es la misma para todas. Encuentra sólo lo suyo. También le queda en [Mis envíos](answering.md#volver-a-leer-lo-que-enviaste), con **Recibido**.

![Lo que lee una persona: el nombre del curso, el número, que lo han rellenado para ella y a quién escribir si algo no está bien, su certificado y sus datos](../images/received.png)

Debajo del título pone a quién escribir si algo no está bien. Es el contacto del formulario: [ponlo en el editor](editor.md).

- Quien no tiene nada lee con qué correo ha entrado, por si tiene otra cuenta.
- De lo de las demás personas no se ve nada, ni cuántas son.

## Lo que has añadido

En **Respuestas** están todas, con el correo de cada persona, y haces con ellas lo mismo que con las que llegan solas: buscarlas, ver el [resumen](summary.md), [descargarlas](submissions.md#descargarlas) o escribir notas.

Si cambias una pregunta y publicas otra versión, lo que ya habías añadido sigue como estaba hasta que lo cambies.

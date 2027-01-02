# Las respuestas

En **Mis formularios**, pulsa **Ver respuestas**. Hay una fila por cada respuesta, con las más recientes primero, y una columna por cada
pregunta. Una escala por filas tiene una columna por cada fila. Una [tabla](editor.md#tablas) va en una sola, con el nombre de cada dato; al abrir la respuesta se ve como una tabla. Un hueco vacío es una pregunta sin responder, o que a esa persona [no le ha
aparecido](branching.md).

![Las respuestas de un formulario, en una tabla, con el buscador y el botón Descargar encima](../images/submissions.png)

Si el formulario [pide la cuenta](settings.md#quién-puede-responder), las primeras columnas son **Enviado por** y **Correo de la cuenta**. En las
respuestas anónimas esos huecos están vacíos y, si lo son todas, no hay columnas. En las que [llegaron por correo](requests.md#recibirlas-también-por-correo) está lo que puso quien escribió, sin comprobar.

Si es un cuestionario, hay también una columna con la nota de cada persona. Se explica en [Corregir un cuestionario](correcting.md).

Si es una solicitud, hay una columna que dice en qué está cada una: recibida, en revisión, por corregir, aceptada, denegada o retirada. Se explica en [Revisar solicitudes](requests.md).

Para ver de un vistazo qué dicen todas juntas, con gráficos, pulsa **Resumen**. Se explica en [su página](summary.md).

Si esperas una respuesta de cada grupo, departamento o asignatura, pulsa **Qué falta** para ver cuáles no han llegado. Se explica en [Saber qué falta](missing.md).

## Buscar una respuesta

Escribe en **Buscar en las respuestas**. Se busca en todo lo que se ha respondido, en el número que recibió la persona al enviarla y,
si se sabe, en su nombre y en su correo.

- Da igual escribir con acentos o sin ellos, y con mayúsculas o minúsculas.
- Si escribes varias palabras, salen las respuestas que las tienen todas, aunque estén en preguntas distintas. «garcía biblioteca» encuentra
  a Ana García, que recoge el material en la biblioteca.

## Ordenarlas

Pulsa el título de una columna. Si lo pulsas otra vez, el orden se invierte. Las que no tienen respuesta en esa pregunta quedan siempre al
final. En el móvil, elige el orden en la lista que hay debajo del buscador.

## Elegir las columnas

Si el formulario tiene muchas preguntas, pulsa **Columnas** y deja marcadas las que quieras ver. En **Buscar una columna** encuentras una por su nombre, y **Marcar todas** y **Quitar todas** lo hacen con las que salen en la lista.

![La ventana donde se marcan las columnas que se ven en la tabla](../images/columns.png)

- **Sólo cambia lo que ves tú,** en ese formulario, y se queda así para la próxima vez y en cualquier ordenador. El botón dice cuántas ves.
- **Las demás siguen ahí:** al buscar se mira en todas, al abrir una respuesta se lee entera y al descargar van todas.
- **Si después se añade una pregunta,** su columna sale sola.
- El número se ve siempre y, si los hay, el estado y la nota también.

En el móvil no hay columnas: de cada respuesta se ven las dos primeras que tengas marcadas y tengan algo.

## Leer una entera

Pulsa su número, o cualquier parte de la fila. Con **Anterior** y **Siguiente** pasas a las que tiene al lado, en el mismo orden y sin salir
de la búsqueda. **Imprimir** la prepara para el papel, o para guardarla en PDF.

Debajo del número pone cuándo se envió y cuánto **tardó** esa persona. Se cuenta desde que abrió el formulario hasta que lo envió, con las pausas: si lo dejó a medias y lo terminó al día
siguiente, tardó un día.

![Una respuesta entera: su número, su fecha y lo que se respondió a cada pregunta](../images/submission.png)

Si el formulario ha cambiado desde entonces, pone con qué versión se respondió, y las preguntas son las de esa versión. Quien lo edita puede pulsar **Ver cómo era** para leer también la ayuda que tenía.

Si el formulario [escribe documentos](letters.md), están debajo del número, en **Documentos**: pulsa uno para leerlo, imprimirlo o guardarlo en PDF. Si pone **borrador**, quien respondió todavía no lo puede leer.

## Notas internas

Para apuntar algo de una respuesta, como que has llamado a esa persona, ábrela y pulsa **Añadir una nota**. Pone quién la ha escrito y cuándo, y en la tabla sale un dibujo al lado del número de las que tienen alguna.

![Una respuesta con dos notas internas, cada una con quién la escribió y cuándo](../images/notes.png)

- **Las leen todas las personas que ven las respuestas,** y no quien la envió. Tampoco le llega ningún aviso.
- **Una nota no se cambia.** Si te has equivocado, pulsa **Quitar** y escribe otra. Cada persona quita las suyas, y quien creó el formulario, cualquiera.
- **Salen al imprimir la respuesta.** De las descargas, van sólo en el `.json`.

Si apuntas lo mismo en todas, como un número de expediente, es mejor [una pregunta para la unidad](#lo-que-rellena-tu-unidad).

> [!IMPORTANT]
> Cualquiera puede pedir a la universidad los datos que guarda sobre su persona, y una nota es uno de ellos. Apunta lo que haga falta para el trabajo, y nada que no quisieras que leyera.

## Lo que rellena tu unidad

Además de notas, puedes tener preguntas que respondéis vosotros en cada una, como el número de expediente, si está todo o cuánto se concede. Salen también en la tabla, así que se pueden buscar, ordenar y descargar.

Se preparan en el editor, con [Añadir preguntas para la unidad](editor.md#preguntas-para-la-unidad). Después:

1. Abre una respuesta y baja hasta ese apartado, debajo de lo que respondió esa persona.
2. Rellena lo que sepas. No hace falta que sea todo de una vez.
3. Pulsa **Guardar**.

![Una solicitud de ayuda: debajo de lo que pide, las comprobaciones y la propuesta que rellena la unidad, con el importe ya calculado y el botón Guardar](../images/unit-answers.png)

- **Lo puede rellenar cualquiera que vea esa respuesta.**
- **Nada se guarda hasta que pulsas el botón.** Si te vas antes, te pregunta. En una solicitud, al pulsar **Aceptar**, **Denegar** o cualquier otro botón de su estado, se guarda antes lo que hayas puesto.
- **Quien respondió no lo ve,** salvo las respuestas en las que pone **La lee quien la envió**. Ésas le salen en cuanto guardas, en **Mis envíos** o con su enlace, sin ningún aviso. Si pone para qué estados hace falta, le salen sólo cuando la solicitud está en uno de ellos.
- **Lo que se calcula** usa también lo que respondió esa persona. Si luego lo corrige, se vuelve a calcular.
- **Si otra persona guarda algo mientras tanto,** no lo pierdes: lo suyo sale ya puesto. Si habéis tocado la misma pregunta, lees lo que ha puesto y eliges.
- **Debajo del botón,** en **cambios guardados**, está quién ha puesto cada cosa, cuándo, y qué ponía antes.

Si cambias esas preguntas y publicas, valen las nuevas para todas las respuestas, también las que ya habían llegado. Lo que estaba puesto en una pregunta que has quitado se sigue leyendo en **Lo que ya no se pide**.

### En muchas a la vez

Si ya lo tienes en una hoja de cálculo, o son cientos, no hace falta que las abras una a una. En **Descargar**, pulsa **Rellenar desde una hoja de cálculo** y:

1. Descarga la hoja.
2. Ábrela con Excel, LibreOffice o Google Sheets, rellena las columnas que te dice la página y guárdala como `.xlsx`.
3. Elígela, o suéltala en la página.
4. Mira qué va a cambiar, y pulsa **Guardar**. Hasta entonces no se guarda nada.

![La página para rellenar desde una hoja de cálculo, con sus tres pasos. Debajo, las tres respuestas que van a cambiar, con lo que se pone en cada una y lo que había antes](../images/fill-in.png)

- **Cada fila se busca por su número.** Da igual en qué orden estén, y puedes quitar filas y las columnas que no uses. No cambies los títulos de las que rellenas.
- **Sólo se leen las columnas de la unidad.** Si cambias en la hoja lo que respondió alguien, no pasa nada: aquí sigue igual.
- **Una casilla en blanco no borra lo que haya.** Para quitar algo, abre esa respuesta.
- **Una casilla escrita sustituye a lo que haya,** aunque lo pusiera otra persona después de descargar la hoja. Por eso la lista dice lo que había **antes**.
- **Si algo está mal, no se guarda nada.** La página te dice en qué fila está y qué le pasa: lo corriges en la hoja y la eliges otra vez.
- Escribe las opciones con su nombre y, si son varias, separadas por comas. En una pregunta de sí o no, **Sí** o **No**.
- **Lo que se calcula** sale solo. Las tablas, los horarios y las preguntas de ordenar se rellenan en cada respuesta.

Si una pregunta de la unidad se llama igual que otra columna, en la hoja lleva detrás **(unidad)**, para que no se confundan. Caben 20.000 filas en cada hoja.

## Los ficheros que han adjuntado

En la tabla está el nombre del fichero o, si son varios, cuántos hay. Abre la respuesta y pulsa **Descargar** al lado de cada uno, o [descárgalos todos a la vez](#descargarlas). También se busca por
su nombre.

> [!WARNING]
> Vienen de fuera de la universidad. Se ha mirado si tienen virus, pero ningún antivirus los conoce todos. No actives las macros de un documento que no esperabas, y ten al día el
> antivirus de tu ordenador.

Sólo los puede descargar quien ve las respuestas. El enlace no le sirve a nadie más, aunque se lo envíes.

## Descargarlas

Pulsa **Descargar** y elige:

| Formato | Para qué |
|---|---|
| Hoja de cálculo, `.xlsx` | Abrirla con Excel, LibreOffice o Google Sheets. Los números, las fechas y las horas se pueden sumar, filtrar y ordenar |
| Texto separado por comas, `.csv` | Llevarla a otro programa que lo pida |
| Datos para programas, `.json` | Que la use quien programa. Lleva también las preguntas |
| Los ficheros, `.zip` | Tener a la vez todo lo que han adjuntado. Sólo sale si hay alguno, con lo que ocupan entre todos |

En los tres primeros van también cuándo se envió cada respuesta, cuándo la **empezó** quien la envió y, si se saben, su nombre y su correo. De los ficheros adjuntos van sólo los nombres. Si un número es de algo, como euros, lo dice el título de su columna:
**El viaje (€)**. Si una respuesta [se calcula y se puede cambiar](calculations.md#si-lo-calculado-es-sólo-una-propuesta), detrás hay una columna más con lo calculado: **Calculado: El viaje (€)**.

Se descargan todas las respuestas, y no sólo las de la página que estás viendo. **Si hay algo escrito en el buscador, sólo las encontradas.**

> [!WARNING]
> El fichero tiene los datos de las personas que han respondido, y ya no está protegido por tu cuenta. Guárdalo donde sólo lo vea quien
> tenga que verlo, y bórralo cuando no haga falta.

En el `.zip` hay una carpeta por cada respuesta, con su número, y cada fichero lleva delante el nombre de su pregunta: `K9TR-4WLC/Carta de aceptación - carta.pdf`. Con el número
encuentras su fila en la hoja de cálculo. Si ocupa mucho, escribe algo en el buscador y descárgalo por partes.

En el `.csv`, si una respuesta empieza por `=`, `+`, `-` o `@`, lleva delante un apóstrofo, como en `'+34 600 000 000`. Es para que ningún
programa la tome por una fórmula.

### Las filas de una tabla

Si el formulario tiene [una tabla](editor.md#tablas), la hoja de cálculo `.xlsx` lleva una hoja más por cada una, con el nombre de la pregunta. Hay una línea por cada fila que alguien ha rellenado, y así se pueden sumar, filtrar y ordenar los gastos de todo el mundo:

| Número | Fila | Concepto | Fecha | Importe (€) |
|---|---|---|---|---|
| K9TR-4WLC | 1 | Tren | 20/11/2026 | 45,5 |
| K9TR-4WLC | 2 | Hotel | 21/11/2026 | 120 |
| P2MX-7HQD | 1 | Autobús | 03/12/2026 | 12 |

El **Número** dice de qué respuesta es cada línea: búscalo en la primera hoja para saber quién la envió.

En la primera hoja, y en el `.csv`, todas las filas de una persona van en una sola casilla.

### Las fechas de un horario

Si pregunta por [un horario](editor.md#horarios), la hoja de cálculo lleva otra hoja con **una línea por cada fecha**, y no por cada semana:

| Número | Fecha | Día | Empieza | Termina |
|---|---|---|---|---|
| K9TR-4WLC | 01/02/2027 | lunes | 10:00 | 12:00 |
| K9TR-4WLC | 05/02/2027 | viernes | 16:00 | 17:30 |
| P2MX-7HQD | 01/02/2027 | lunes | 11:00 | 13:00 |

Ordénala por **Fecha** y por **Empieza** para ver quién coincide. Los días que no se cuentan no están.

Al abrir una respuesta, las fechas están en **Ver las fechas**. Salen siempre de la versión que respondió esa persona: si después añades un festivo y publicas, lo que ya ha llegado no cambia.

### La nota de un cuestionario

En un [cuestionario](quizzes.md), los tres primeros llevan también lo que se ha corregido:

- **Nota y nota máxima** de cada persona. Si a la suya le falta algo por corregir, la nota va en blanco, para que no cuente en una media como si estuviera terminada.
- **Estado:** por corregir, corregida, sin publicar o publicada. Sólo sale si hay algo que corregir a mano o que publicar.
- **Puntos** de cada pregunta, en una columna detrás de lo que se respondió.
- **Comentarios,** si has escrito alguno: el de todo el cuestionario, al lado de la nota; el de una pregunta, detrás de sus puntos.

### En qué está una solicitud

En una [solicitud](requests.md), la hoja de cálculo y el `.csv` llevan dos columnas más: **Estado**, y **Desde**, con la fecha en que pasó a él. Si al cambiarla se ha escrito algo, hay otra: **Comentario**. En el `.json` va todo lo que se ha hecho con cada una, y [los mensajes](requests.md#escribirte-con-quien-la-envió).

### De cuál viene

Si es la segunda parte de [otro formulario](next-form.md), hay una columna **Viene de** con el número de lo que se había enviado antes. Con ese número también la encuentras en **Buscar**.

## Si el formulario ha cambiado

Cada respuesta se lee con las preguntas que tenía el formulario cuando se rellenó. En la tabla están las de ahora y, después, las que ya se han
quitado: no se pierde nada de lo respondido.

Si se aceptó [un texto](editor.md#aceptar-un-texto), al abrir la respuesta se lee el que se aceptó, aunque ahora sea otro.

## Si se puede responder en varios idiomas

Llegan todas juntas, y las preguntas se leen siempre en el idioma en que escribiste el formulario. En la tabla y en las descargas hay una columna más, **Idioma**, con el que usó cada persona; al
abrir una respuesta, pone **Respondida en inglés**, o el que sea.

Lo que cada persona ha escrito está como lo escribió: no se traduce. Las opciones que ha elegido, los números y las fechas se leen igual que en las demás.

## Si alguien cambia la suya

Sólo pasa si lo has permitido en [los ajustes](settings.md#cambiar-lo-enviado). En la tabla y en las descargas aparece la columna **Cambiada**, con la fecha de la
última vez. Pulsa su título para ver primero las que han cambiado. Lo que lees es siempre lo último que se ha enviado; lo que ponía antes no se guarda.

## Si a alguien se le acabó el tiempo

Sólo pasa si el formulario tiene un [tiempo máximo](settings.md#un-tiempo-máximo-para-responder). Su respuesta llega con lo que había respondido, y al abrirla pone que se
envió sola: puede que falten preguntas obligatorias. En la descarga `.json` lleva `isTimeOver`.

## Eliminarlas

Sólo puede hacerlo [la persona de la que es el formulario](people.md). **No se pueden recuperar**: si te van a hacer falta, [descárgalas](#descargarlas) antes.

- **Una.** Ábrela y pulsa **Eliminar**, al lado de **Imprimir**.
- **Todas.** En **Ajustes**, al final de la página, pulsa **Eliminar las respuestas**. Tienes que escribir cuántas son. Si llega otra mientras lo decides, no se elimina ninguna hasta que lo confirmes otra
  vez. El formulario se queda como está y, si estaba abierto, sigue recibiendo respuestas.

![La pregunta antes de eliminar todas las respuestas, que pide escribir cuántas son](../images/remove.png)

Con cada respuesta se van sus ficheros, y deja de salir en **Mis envíos** a quien la envió. No le llega ningún aviso.

En **Ajustes** queda apuntado quién eliminó respuestas, cuándo y el número de cada una, y no lo que ponía en ellas. Lo ve quien puede editar el formulario.

Si el formulario admite [una respuesta por persona](settings.md#una-respuesta-por-persona), quien había enviado la que eliminas puede volver a responder. Si era anónima no se sabe quién fue, y no puede: sólo
podrá si eliminas todas.

**Si alguien te pide que borres sus datos,** busca su nombre y su correo en el buscador de la tabla, y elimina lo que haya enviado. Mira también si ha preguntado [alguna duda](doubts.md#eliminarlas). Borra también los ficheros que te hayas descargado. En las
[copias de seguridad](../install.md#lo-que-se-ha-eliminado) sigue estando hasta que caducan, y un correo que te envió, hasta 30 días en el buzón de la universidad: díselo a quien administra Kadu Forms.

Si no ves el botón, tu universidad ha decidido que las respuestas no se eliminen. Lo pone en **Ajustes**.

## Compartirlas

Al principio, las respuestas sólo las ve quien creó el formulario. En la pestaña **Personas** puede [añadir a otras personas o a un grupo](people.md#añadir-a-alguien), para que las vean o para que
también lo editen. También puede hacer que cada persona [vea sólo algunas](people.md#que-cada-persona-vea-sólo-las-suyas), como las de su facultad.

## Recibir un aviso cuando lleguen

En **Personas**, marca [**Avisar por correo**](people.md#recibir-un-aviso-cuando-lleguen-respuestas).

# Las respuestas

En **Mis formularios**, pulsa **Ver respuestas**. Hay una fila por cada respuesta, con las más recientes primero, y una columna por cada
pregunta. Una escala por filas tiene una columna por cada fila. Un hueco vacío es una pregunta sin responder, o que a esa persona [no le ha
aparecido](branching.md).

![Las respuestas de un formulario, en una tabla, con el buscador y el botón Descargar encima](../images/submissions.png)

Si el formulario [pide la cuenta](settings.md#quién-puede-responder), las primeras columnas son **Enviado por** y **Correo de la cuenta**. En las
respuestas anónimas esos huecos están vacíos y, si lo son todas, no hay columnas.

Para ver de un vistazo qué dicen todas juntas, con gráficos, pulsa **Resumen**. Se explica en [su página](summary.md).

## Buscar una respuesta

Escribe en **Buscar en las respuestas**. Se busca en todo lo que se ha respondido, en el número que recibió la persona al enviarla y,
si se sabe, en su nombre y en su correo.

- Da igual escribir con acentos o sin ellos, y con mayúsculas o minúsculas.
- Si escribes varias palabras, salen las respuestas que las tienen todas, aunque estén en preguntas distintas. «garcía biblioteca» encuentra
  a Ana García, que recoge el material en la biblioteca.

## Ordenarlas

Pulsa el título de una columna. Si lo pulsas otra vez, el orden se invierte. Las que no tienen respuesta en esa pregunta quedan siempre al
final. En el móvil, elige el orden en la lista que hay debajo del buscador.

## Leer una entera

Pulsa su número, o cualquier parte de la fila. Con **Anterior** y **Siguiente** pasas a las que tiene al lado, en el mismo orden y sin salir
de la búsqueda. **Imprimir** la prepara para el papel, o para guardarla en PDF.

Debajo del número pone cuándo se envió y cuánto **tardó** esa persona. Se cuenta desde que abrió el formulario hasta que lo envió, con las pausas: si lo dejó a medias y lo terminó al día
siguiente, tardó un día.

![Una respuesta entera: su número, su fecha y lo que se respondió a cada pregunta](../images/submission.png)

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
| Hoja de cálculo, `.xlsx` | Abrirla con Excel, LibreOffice o Google Sheets. Los números y las fechas se pueden sumar, filtrar y ordenar |
| Texto separado por comas, `.csv` | Llevarla a otro programa que lo pida |
| Datos para programas, `.json` | Que la use quien programa. Lleva también las preguntas |
| Los ficheros, `.zip` | Tener a la vez todo lo que han adjuntado. Sólo sale si hay alguno, con lo que ocupan entre todos |

En los tres primeros van también cuándo se envió cada respuesta, cuándo la **empezó** quien la envió y, si se saben, su nombre y su correo. De los ficheros adjuntos van sólo los nombres.

Se descargan todas las respuestas, y no sólo las de la página que estás viendo. **Si hay algo escrito en el buscador, sólo las encontradas.**

> [!WARNING]
> El fichero tiene los datos de las personas que han respondido, y ya no está protegido por tu cuenta. Guárdalo donde sólo lo vea quien
> tenga que verlo, y bórralo cuando no haga falta.

En el `.zip` hay una carpeta por cada respuesta, con su número, y cada fichero lleva delante el nombre de su pregunta: `K9TR-4WLC/Carta de aceptación - carta.pdf`. Con el número
encuentras su fila en la hoja de cálculo. Si ocupa mucho, escribe algo en el buscador y descárgalo por partes.

En el `.csv`, si una respuesta empieza por `=`, `+`, `-` o `@`, lleva delante un apóstrofo, como en `'+34 600 000 000`. Es para que ningún
programa la tome por una fórmula.

## Si el formulario ha cambiado

Cada respuesta se lee con las preguntas que tenía el formulario cuando se rellenó. En la tabla están las de ahora y, después, las que ya se han
quitado: no se pierde nada de lo respondido.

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

Sólo puede hacerlo quien creó el formulario. **No se pueden recuperar**: si te van a hacer falta, [descárgalas](#descargarlas) antes.

- **Una.** Ábrela y pulsa **Eliminar**, al lado de **Imprimir**.
- **Todas.** En **Ajustes**, al final de la página, pulsa **Eliminar las respuestas**. Tienes que escribir cuántas son. Si llega otra mientras lo decides, no se elimina ninguna hasta que lo confirmes otra
  vez. El formulario se queda como está y, si estaba abierto, sigue recibiendo respuestas.

![La pregunta antes de eliminar todas las respuestas, que pide escribir cuántas son](../images/remove.png)

Con cada respuesta se van sus ficheros, y deja de salir en **Mis envíos** a quien la envió. No le llega ningún aviso.

En **Ajustes** queda apuntado quién eliminó respuestas, cuándo y el número de cada una, y no lo que ponía en ellas. Sólo lo ve quien creó el formulario.

Si el formulario admite [una respuesta por persona](settings.md#una-respuesta-por-persona), quien había enviado la que eliminas puede volver a responder. Si era anónima no se sabe quién fue, y no puede: sólo
podrá si eliminas todas.

**Si alguien te pide que borres sus datos,** busca su nombre y su correo en el buscador de la tabla, y elimina lo que haya enviado. Borra también los ficheros que te hayas descargado. En las
[copias de seguridad](../install.md#lo-que-se-ha-eliminado) sigue estando hasta que caducan: díselo a quien administra Kadu Forms.

Si no ves el botón, tu universidad ha decidido que las respuestas no se eliminen. Lo pone en **Ajustes**.

## Compartirlas

Al principio, las respuestas sólo las ve quien creó el formulario. Si es tuyo, tienes al lado de **Respuestas** la página **Personas**, donde
está quién puede verlas:

![La página Personas, con quien creó el formulario y alguien que aún no ha entrado](../images/members.png)

- **Para añadir a alguien,** escribe el correo con el que entra en Kadu Forms y pulsa **Añadir**. No le llega ningún aviso: díselo tú.
- **Si pone «Aún no ha entrado»,** nadie ha entrado todavía con ese correo. Podrá verlas en cuanto lo haga. Si te dice que ya ha entrado,
  comprueba que la dirección es la misma.
- **Para que deje de verlas,** pulsa **Quitar**. Vale desde ese momento. Lo que ya se haya descargado, lo sigue teniendo.

Quien añades ve las respuestas y las descarga. No puede cambiar el formulario, ni ver o cambiar esta lista.

## Recibir un aviso cuando lleguen

Al principio no se avisa a nadie. Si el formulario es tuyo, marca **Avisar por correo** en **Personas**, al lado de tu nombre o del de cualquiera
que pueda ver las respuestas.

- El primer correo sale en cuanto llega una respuesta. Si llegan más, van juntas en otro, un cuarto de hora después.
- Dice cuántas han llegado y si alguien ha cambiado la suya, y lleva a ellas. **No dice lo que han respondido**, para que esos datos no se queden en un buzón.
- A quien aún no ha entrado no se le puede avisar. Podrás marcarlo cuando entre.
- Para dejar de recibirlos, quita la marca. Si el formulario es de otra persona, pídeselo a ella: el correo dice quién es.

Si pone que falta comprobar un correo, o que no hay servidor de correo, lo arregla quien administra Kadu Forms en tu universidad.

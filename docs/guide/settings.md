# Los ajustes de un formulario

En **Ajustes** decides quién puede responder un formulario, cuándo, qué pasa al terminar y si sale en la página de inicio. Al final de la página puedes [eliminar las
respuestas](submissions.md#eliminarlas) o [el formulario](README.md#eliminar-un-formulario). Los ve y los cambia quien [puede editarlo](people.md), menos eliminar, que es de quien lo creó.

**Lo que cambias vale al momento, sin publicar otra vez.** Al copiar un formulario, o al descargar su definición, los ajustes no van: el nuevo empieza
como cualquier otro.

![La página Ajustes: responde quien entre con su cuenta, una vez, y el formulario recibe respuestas](../images/settings.png)

## Quién puede responder

| Si eliges | Quién responde | Qué ves en sus respuestas |
|---|---|---|
| **Cualquiera que tenga la dirección** | También quien no es de la universidad | Lo que escriba. Si necesitas saber quién es, pregúntaselo |
| **Quien entre con su cuenta** | Quien tenga una cuenta para entrar en Kadu Forms | Además, el nombre y el correo de su cuenta, sin preguntárselos |
| **Sólo las personas y grupos que digas** | Quien esté en tu lista, y también entra con su cuenta | Lo mismo |
| **Nadie: lo rellena la unidad** | Nadie. Escribes tú los datos de cada persona, y cada una [lee sólo lo suyo](delivering.md) | El correo de la persona para la que es |

Si pides la cuenta, quien abre la dirección sin haber entrado ve de qué es el formulario y un botón para entrar. No ve las preguntas. Al
entrar vuelve al mismo sitio, y lee con qué nombre responde antes de empezar.

![El principio de un formulario que pide la cuenta: dice con qué nombre se responde](../images/fill-account.png)

### Sólo algunas personas y grupos

Debajo aparece la lista. Mientras está vacía, no puede responder nadie.

- **Personas.** Escribe sus correos, los mismos con los que entran en Kadu Forms. Puedes pegar muchos a la vez, copiados de una hoja de cálculo o de los
  destinatarios de un mensaje. Si alguno está mal escrito, no se añade ninguno y pone cuál es.
- **Grupos.** Son los de la universidad, como un departamento o el alumnado de una titulación. Al escribir salen los de quienes ya han entrado alguna vez. Si el
  que buscas no sale, escribe su nombre tal como es; mientras ponga **Aún no ha entrado nadie**, puede que tenga otro nombre. Si no sabes cuáles hay,
  pregunta a quien administra Kadu Forms.

![La lista de quién puede responder: un grupo, dos personas y los campos para añadir más](../images/allowlist.png)

Quien abre la dirección sin estar en la lista lee que no puede responder y con qué cuenta ha entrado, por si tiene otra. Para que deje de poder,
pulsa **Quitar**: vale al momento, aunque estuviera a medias. Lo que ya haya enviado se conserva.

A nadie le llega un aviso al añadirlo: díselo tú, o [invita por correo](inviting.md) a las personas de la lista. Y si tú también tienes que responder, ponte en la lista.

> [!NOTE]
> Los grupos de cada persona se miran cuando entra. Si alguien acaba de cambiar de grupo, tiene que pulsar **Salir** y volver a entrar.

### Una respuesta por persona

Sólo se puede elegir si pides la cuenta. Quien ya ha respondido y vuelve a la dirección lee que ya tenemos su respuesta y,
si no era anónima, puede [volver a leerla](answering.md#volver-a-leer-lo-que-enviaste).

Si lo marcas cuando ya han llegado respuestas, quienes las enviaron con su nombre tampoco pueden repetir. Las anónimas no se pueden contar: en
esas, vale desde que lo marcas.

### Respuestas anónimas

Las personas entran con su cuenta, pero con la respuesta no se guarda quién la envía, y no se puede saber desde Kadu Forms. Se lo dice la página
antes de empezar.

- **También puede ser una por persona.** Se apunta quién ha respondido, aparte, y no cuál es su respuesta. Tú no ves esa lista.
- **No preguntes lo que descubre a la persona.** Si pides el puesto y la edad en un departamento de seis, las respuestas ya no son anónimas.
- **Si has [invitado por correo](inviting.md#si-las-respuestas-son-anónimas),** ya no puedes dejar de marcarlo.
- **Las que tenían nombre lo conservan.** Al marcarlo, son anónimas las que llegan desde entonces.
- **Si dejas de marcarlo,** quien ya estaba respondiendo no envía nada con su nombre sin saberlo: se le dice qué ha cambiado, y decide.

> [!NOTE]
> Quien administra los servidores de la universidad puede ver la base de datos. En un formulario anónimo de una respuesta por persona, ahí está quién
> ha respondido. Si han sido muy pocas personas, o respondieron a horas muy distintas, podría llegar a deducir de quién es una respuesta. Para una
> consulta delicada, no lo limites a una por persona, o deja que responda cualquiera que tenga la dirección.

### Cambiar lo enviado

Al principio, lo que se envía ya no se puede cambiar. Si marcas **Se puede cambiar lo enviado**, cada persona puede [corregir su
respuesta](answering.md#cambiar-lo-que-enviaste) mientras el formulario las reciba. Va bien con una respuesta por persona: quien se equivoca lo arregla sin
escribirte.

- **Hace falta saber de quién es cada respuesta.** Por eso hay que pedir la cuenta, y no puede ser anónima.
- **No se puede en [un cuestionario](quizzes.md#cuándo-lo-ve) si la nota se ve al enviar.** Bastaría con enviarlo para saber qué hay que corregir. Si la publicas más adelante, sí: cada persona puede cambiar su respuesta
  hasta que publiques su nota, y ya no, aunque la ocultes después.
- **En [una solicitud](requests.md), sólo hasta que alguien la empiece a revisar.** Desde ese momento no cambia, salvo que le [pidas que la corrija](requests.md#pedir-que-se-corrija-algo), y quien la envió lo lee en «Mis envíos».
- **Tú ves siempre lo último.** Lo que ponía antes no se guarda. En [las respuestas](submissions.md#si-alguien-cambia-la-suya) pone cuáles han cambiado y cuándo.
- **Cierra el formulario antes de ponerte a trabajar con las respuestas,** si no es una solicitud. Mientras esté abierto, cualquiera puede cambiar la suya.

## Retirar una solicitud

Sólo sale si el formulario es [una solicitud](requests.md). Al principio está marcado **Se puede retirar**: quien la envió puede decir que ya no la quiere, mientras no esté aceptada ni denegada. Se explica en [Si quien la envió la retira](requests.md#si-quien-la-envió-la-retira).

Desmárcalo si retirarla tiene consecuencias que hay que hablar antes. Entonces tendrá que escribir al contacto del formulario.

## Recibir solicitudes por correo

Sólo sale si el formulario es [una solicitud](requests.md) y en la universidad hay un buzón para esto. Marca **Recibir también las que lleguen por correo**, y da la dirección que aparece a quien prefiera escribir. Se explica en
[Recibirlas también por correo](requests.md#recibirlas-también-por-correo).

## Que salga en la página de inicio

Al principio, un formulario sólo lo encuentra quien tiene la dirección. No cuentes con que nadie más dé con ella: lleva el título, y se puede reenviar. Si sólo deben responder algunas personas, dilo en [Quién puede responder](#quién-puede-responder). Si es para todo el mundo, marca **Que salga en la página de inicio**. Ahí se
leen su título y su resumen, mientras recibe respuestas. Si sólo pueden responder algunas personas y grupos, sólo lo ven ellas, después de entrar.

Si en la universidad hay [secciones](sections.md) y puedes poner formularios en alguna, elige cuál en **En qué sección**. Saldrá junto a los demás de ese servicio, y también en la página de la sección. Si te falta la de tu servicio, pide a quien administra que te añada.

Si lo has [traducido](editor.md#traducirlo-a-otros-idiomas), cada persona los lee en su idioma.

## Que se puedan preguntar dudas

Al principio, quien tiene una duda escribe al contacto del formulario. Si marcas **Se pueden preguntar dudas**, la puede preguntar desde la página en la que está. Te llegan a la pestaña **Dudas**, y se explica en [Responder dudas](doubts.md).

Si en la universidad no está conectado el correo, hay que pedir la cuenta: sin ella no habría cómo hacer llegar la respuesta.

## Cuándo se puede responder

Al publicarlo, un formulario recibe respuestas hasta que lo cierras. Lo puedes hacer con el botón, o decir en qué fecha y a qué hora.

### Abrir y cerrar en una fecha

Escribe la fecha y la hora en **Se abre**, en **Se cierra** o en las dos. Lo que dejes vacío lo haces tú con el botón.

![El grupo Cuándo: el formulario está programado, con la fecha en que se abre, la fecha en que se cierra y un mensaje](../images/dates.png)

- **Antes de que se abra,** el formulario está **Programado**. Ya puedes compartir la dirección: quien la abre lee cuándo se podrá responder, y no ve las
  preguntas. En la página de inicio sale cuando se abre.
- **Mientras se puede responder,** hasta cuándo está a la vista desde el principio.
- **A la hora de cierre,** se cierra solo. Lo que se envía después no se guarda, aunque alguien lo hubiera empezado antes. Si el formulario tiene
  [tiempo máximo](#un-tiempo-máximo-para-responder), se envía lo que cada uno llevaba.

La hora es la de tu ordenador. Quien está en otro país lee la suya.

**El botón manda sobre las fechas.** **Empezar a recibir respuestas** lo abre antes de tiempo. Si vuelves a abrirlo cuando ya se había cerrado en su fecha, esa
fecha se borra: escribe otra si hace falta.

### Dejar de recibir respuestas

Pulsa **Dejar de recibir respuestas**. Desde ese momento:

- Quien abre la dirección ve que ya no se puede responder.
- Si alguien lo estaba rellenando, no puede enviarlo, y se le dice. Con [tiempo máximo](#un-tiempo-máximo-para-responder), se le acaba el tiempo y se envía lo
  que llevaba.
- Tú sigues teniendo las respuestas, y en **Mis formularios** pone **Cerrado**.

Con **Volver a recibir respuestas** se abre otra vez, en la misma dirección. Publicar una versión nueva no lo abre.

### Un tiempo máximo para responder

Para una prueba, o para que nadie se eternice, escribe los minutos en **Tiempo máximo para responder, en minutos**. Puede ser hasta un día, 1440. Vacío, no hay
límite.

![La página de antes de empezar: tienes 30 minutos, corren aunque cierres la página, y al acabarse se envía lo que hayas respondido](../images/time-limit.png)

- **Antes de empezar,** cada persona lee cuánto tiempo tiene. No ve las preguntas hasta que pulsa **Empezar**.
- **Mientras responde,** ve siempre cuánto le queda. El tiempo corre aunque cierre la página, y si vuelve sigue donde estaba.
- **Al acabarse,** se envía lo que haya respondido, también si cerró la página o se quedó sin conexión. Pueden faltar preguntas obligatorias, o todas: en la página de
  esa respuesta pone que se envió sola.

Si el formulario se cierra antes, el tiempo se acaba con él, y se dice en la página de antes de empezar. Si cambias los minutos, valen para quien empiece después.

**Pide la cuenta, y una respuesta por persona.** Si no, cualquiera puede empezar, leer las preguntas y volver a empezar en otro navegador.

**Si alguien necesita más tiempo,** [crea una copia](editor.md#crear-uno) del formulario con más minutos y dale esa dirección. Los minutos de la copia los pones tú: los
ajustes no se copian.

Con un tiempo máximo no se puede permitir que [se cambie lo enviado](#cambiar-lo-enviado).

> [!NOTE]
> Lo que se está respondiendo se guarda en el servidor, para poder enviarlo cuando se acabe el tiempo. Hasta entonces no lo ves, ni en la tabla ni en las
> descargas.

### Un mensaje para cuando esté cerrado

Quien llega tarde lee «Ya no recibe respuestas» y que escriba a tu contacto, si está en los datos del formulario. En **Mensaje para cuando esté cerrado** puedes
decir otra cosa, como cuándo es la próxima convocatoria.

### Los mensajes, en otros idiomas

Si has [traducido el formulario](editor.md#traducirlo-a-otros-idiomas), debajo de cada mensaje hay un campo para cada idioma. Escribe ahí su traducción. Se guarda sola y vale
desde ese momento, sin volver a publicar.

![El grupo Al terminar: el mensaje en castellano y, debajo, un campo para el catalán, sin traducir, y otro para el inglés](../images/messages.png)

El que dejes vacío se lee en el idioma original.

## Al terminar

Quien envía el formulario lee «Hemos recibido tu respuesta», con un número y la fecha. Si imprime esa página, o la guarda en PDF, sale también todo lo que ha
respondido. Al salir de ella ya no está en el navegador, por si es un ordenador que usan más personas. Quien ha respondido con su cuenta lo tiene además en
[Mis envíos](answering.md#volver-a-leer-lo-que-enviaste), si no era anónimo.

![La página de después de enviar, con el mensaje de quien pregunta, el número y la fecha](../images/sent.png)

- **Mensaje al terminar.** Di qué pasa después: cuándo contestarás, o dónde se recoge algo. Sólo lo lee quien ya lo ha enviado. También se puede [traducir](#los-mensajes-en-otros-idiomas).
- **Ofrecer enviar otra respuesta.** Pone un botón para volver a empezar, útil si cada persona suele enviar varias. Con una respuesta por persona no se puede.
- **Enviar una copia por correo.** A quien responde le llega el número, la fecha, tu mensaje y lo que ha escrito. Sólo se puede si pides la cuenta, porque de ahí sale
  la dirección, y si las respuestas no son anónimas.

> [!IMPORTANT]
> La copia se queda en el buzón de cada persona. Si preguntas algo delicado, como un dato de salud, no la envíes.

## Otro formulario después

Si tu trámite va en dos partes, como pedir una ayuda y justificarla, puedes ofrecer el segundo formulario a quien ha enviado éste, con sus datos ya puestos. Se explica en [Ofrecer otro formulario después](next-form.md).

## Si es un cuestionario

En un [cuestionario](quizzes.md) hay un grupo más, **Cuestionario**, para elegir [qué ve quien responde](quizzes.md#qué-ve-quien-responde): nada, su nota, también sus aciertos, o también las respuestas correctas. Y [cuándo lo ve](quizzes.md#cuándo-lo-ve): al enviar, o cuando publiques las notas.

Con **Todo** se puede marcar además **Modo práctica**, para [practicar antes de enviar](quizzes.md#practicar-antes-de-enviar).

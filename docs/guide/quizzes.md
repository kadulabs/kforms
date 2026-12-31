# Hacer un cuestionario

Un cuestionario es un formulario en el que las preguntas tienen puntos y una respuesta correcta. Sirve para un examen corto, para una práctica o para que cada persona compruebe lo que sabe.

Todo lo demás es igual: se escribe en el mismo editor, se publica y se comparte de la misma manera, y puede tener páginas, condiciones y [un tiempo máximo](settings.md#un-tiempo-máximo-para-responder).

La nota de cada persona se ve en **Respuestas**. Lo que no se puede corregir solo [lo corriges tú](correcting.md), y después [publicas las notas](correcting.md#publicar-las-notas).

## Convertir un formulario en cuestionario

1. En el editor, pulsa **Cuestionario**, a la izquierda, y marca **Es un cuestionario**.
2. Pulsa **Poner 1 punto a cada pregunta**, o escribe los de cada una.
3. Deja vacías las que no cuentan para la nota, como «¿En qué grupo estás?».

![El editor en «Cuestionario»: a la derecha, los puntos de cada pregunta y diez en total; en el centro, debajo de cada pregunta, cuál es la respuesta correcta](../images/quiz.png)

Arriba pone cuántos puntos hay en total. Se pueden poner hasta dos decimales: 0,5 o 1,25.

El correo, la valoración y la recomendación no pueden tener puntos, porque no hay una respuesta que sea la correcta.

Si quitas la marca, vuelve a ser un formulario normal. Los puntos y las respuestas correctas se guardan, por si vuelves.

## Decir cuál es la correcta

Elige la pregunta. A la derecha, debajo de **Puntos**:

| Pregunta | Qué se dice |
|---|---|
| **Una opción** | Marca el círculo que hay delante de la correcta. Si marcas varias, vale cualquiera de ellas |
| **Varias opciones** | Marca todas las correctas |
| **Sí o no** | Elige una de las dos |
| **Texto** de una línea | Elige **Se corrige sola** y escribe las respuestas que valen, cada una en su línea |
| **Texto** de varias líneas | La corrige siempre una persona |
| **Número** | Escribe el número y, si quieres, un margen: con 4,2 y 0,1 vale cualquiera de 4,1 a 4,3 |
| **Fecha** | Elige el día |
| **Escala por filas** | Elige la correcta debajo de cada fila |
| **Ordenar** | Escribe las opciones en el orden correcto. Quien responde las ve mezcladas |
| **Fichero** | La corrige siempre una persona |

Debajo de cada pregunta, en el centro, se lee cuál es la correcta o quién la corrige. Si falta decirlo, sale un aviso ahí y otro a la izquierda, en su bloque. Puedes publicar así: esa pregunta la corregirá una persona.

![Una pregunta de una opción: cada opción tiene delante un círculo, y el de la correcta está marcado; debajo, abierto, lo que lee quien elige cada una](../images/quiz-question.png)

### En un texto

Da igual que quien responda lo escriba con mayúsculas, sin tildes o con espacios de más. Piensa en las maneras de decir lo mismo: si la respuesta es «ficha de datos de seguridad», quizá valga también «FDS».

Con **Vale si aparece dentro de lo que escriba**, no hace falta que escriba sólo eso. «La FDS del producto» también vale.

Si prefieres leerla, elige **Una persona**. En **Qué mirar al corregirla** puedes apuntar cómo repartes los puntos: sólo lo lee quien corrige.

### Si tiene varias partes

En **Varias opciones**, **Escala por filas** y **Ordenar** puedes elegir **Cómo se puntúa**:

- **Por partes.** Cada acierto vale su parte. En **Varias opciones**, cada una que sobre quita lo mismo que vale una correcta, sin bajar de 0. Si no fuera así, bastaría con marcarlas todas.
- **Sólo si están todas.** O todos los puntos, o ninguno.

## Mensajes y explicación

En la misma pregunta, abre **Mensajes y explicación**:

- **Un mensaje para cada opción,** para decirle a quien la elija por qué no es, o qué ha confundido.
- **La explicación:** por qué la correcta es ésa. Puede llevar formato, enlaces y fórmulas.

Se [traducen](editor.md#traducirlo-a-otros-idiomas) como el resto de los textos.

## Antes de publicar

La página de publicar dice lo que quizá no has pensado: a qué preguntas les falta la correcta, cuáles tienen la correcta y ningún punto, y cuáles tendrá que corregir una persona. Puedes publicar igual.

Sólo hay dos cosas que lo impiden: que ninguna pregunta tenga puntos, y que nadie pueda dar la respuesta correcta, por ejemplo porque es 12 y el máximo es 10.

## Cómo se calcula la nota

La nota es la suma de los puntos de cada pregunta: «6,5 de 8». Se calcula sola al enviar.

- **Lo que no se responde vale 0,** también si lo iba a corregir una persona.
- **Lo que [corrige una persona](correcting.md) no se cuenta hasta que lo corrige.** Mientras falte, la nota es «por ahora», y dice cuántas preguntas quedan y cuántos puntos suman.
- **Sólo cuentan las preguntas que le han salido a cada persona.** Con [condiciones](branching.md), dos personas pueden tener un total distinto.
- **Un texto** se compara sin mirar las mayúsculas, las tildes, los espacios de más ni los signos que tenga alrededor. La ñ y la ç sí cuentan: «ano» no es «año».

Si cambias una respuesta correcta y vuelves a publicar, vale para quien responda desde entonces. Quien ya había enviado conserva la nota con la que tenía la versión que respondió. Para que una respuesta de texto que no habías pensado valga también para quien ya la ha puesto, [dala por buena](correcting.md#dar-por-buena-una-respuesta).

## Qué ve quien responde

Antes de empezar, lee cuántos puntos hay en total y si verá su nota. Qué ve después lo eliges en **Ajustes**, en **Qué ve quien responde**:

| Si eliges | Qué ve |
|---|---|
| **Nada** | Que ha llegado su respuesta |
| **Su nota** | Los puntos que tiene, en total |
| **Su nota y sus aciertos** | También si ha acertado cada pregunta, con sus puntos, y los mensajes de las opciones que ha elegido. Es lo que hay al principio |
| **Todo** | También cuál era la correcta, y la explicación |

![Lo que lee quien envía un cuestionario: su nota y, debajo, cada una de sus respuestas, con si es la correcta, los puntos que tiene y por qué](../images/score.png)

Se puede cambiar en cualquier momento, y vale también para lo que ya se ha enviado. Si pides la cuenta y las respuestas no son anónimas, cada persona vuelve a ver su nota en
[Mis envíos](answering.md#volver-a-leer-lo-que-enviaste), con lo que hayas elegido entonces. Si no, sólo la ve al enviar, y la página le dice que la imprima si la quiere guardar.

**Pide la cuenta, y una respuesta por persona.** Si no, cualquiera puede enviar una para ver qué ha fallado y después enviar la buena.

### Cuándo lo ve

En **Cuándo lo ve**, debajo, eliges entre dos:

- **Al enviar.** Es lo que hay al principio. Lo que corrige una persona sale como «Por corregir», y lo ve cuando [publicas su nota](correcting.md#publicar-las-notas).
- **Cuando publiques las notas.** Al enviar sólo lee que su nota se publicará más adelante. Elígelo **si es un examen**: si no, quien termina el primero puede contar las correctas a quien todavía está respondiendo.

Quien respondió con su cuenta lee la nota que publicas en «Mis envíos». Si no pides la cuenta, o las respuestas son anónimas, la lee con [un enlace que le llega por correo](correcting.md#cómo-se-entera-cada-persona), y para eso hace falta una pregunta donde escriba su dirección. Si falta, los ajustes y la página de publicar te avisan.

Si la nota se ve al enviar, no se puede [cambiar lo enviado](settings.md#cambiar-lo-enviado). Si se publica más adelante, sí, hasta que la publiques. [La copia por correo](settings.md#al-terminar) lleva lo respondido, y no la nota.

**En la vista previa** también sale una nota al terminar, con lo que escribas. Sirve para comprobar que las correctas son las que querías.

## Practicar antes de enviar

Con el **modo práctica**, quien responde comprueba cada pregunta cuando quiere, y la cambia si no ha acertado. Sirve para aprender, no para examinar: antes de enviar puede ver todas las respuestas correctas.

En **Ajustes**, en **Cuestionario**, elige **Todo**, que lo vea **Al enviar**, y marca **Modo práctica**. No se puede con [un tiempo máximo](settings.md#un-tiempo-máximo-para-responder).

![Un cuestionario para practicar: debajo de cada pregunta hay un botón «Comprobar»; en una se lee que está acertada y por qué, y en otra que lo está en parte, qué falla y un botón para ver la correcta](../images/practice.png)

Debajo de cada pregunta sale **Comprobar**. Al pulsarlo se lee:

- **Si ha acertado:** «Acertada», y la explicación.
- **Si no, o si le falta una parte:** el mensaje de lo que ha elegido, para que lo piense otra vez. Puede cambiarla y comprobarla de nuevo, o pulsar **Ver la correcta**, que enseña también la explicación.

En las que corrige una persona se dice que no se pueden comprobar.

**La nota es la de lo que envíe al final.** Cuántas veces ha comprobado cada pregunta, o si ha mirado la correcta, no se guarda: no lo puedes saber.

Escribe mensajes en las opciones que no son. Sin ellos, quien falla sólo lee que no ha acertado.

## Quién ve las respuestas correctas

- **Quien responde, sólo si eliges «Todo», y al enviar o cuando publiques su nota.** Con el [modo práctica](#practicar-antes-de-enviar) también antes, las de las preguntas que compruebe. Antes ve cuántos puntos vale cada pregunta, y nada más. Hasta entonces las correctas ni siquiera llegan a su navegador, así que tampoco las puede encontrar quien sepa buscar en él.
- **[En papel](printing.md)** no salen. Puedes imprimir el cuestionario y repartirlo.
- **Quien puede [editar el formulario](people.md)** las ve y las puede cambiar.
- **Quien abre su [enlace de plantilla](sharing.md#como-plantilla)** también las ve, porque se lleva una copia entera. No lo compartas con quien vaya a responder.

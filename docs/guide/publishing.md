# Probar y publicar un formulario

Mientras es un borrador, un formulario sólo lo ves tú. Al publicarlo, puede responder cualquiera que tenga su dirección o, si lo decides en
[Ajustes](settings.md), sólo quien entre con su cuenta.

## Probarlo

En **Vista previa** está el formulario como lo verá quien responda. Rellénalo hasta el final: puedes equivocarte a propósito, para leer lo que
se dice, y al enviar te da un número de ejemplo. **Nada de lo que escribas ahí se envía ni se guarda.**

Con **Ordenador** y **Móvil** ves cómo queda en cada uno. Mucha gente responde desde el móvil.

![La vista previa de un formulario, como se ve en un móvil](../images/preview.png)

## Publicarlo

1. Pulsa **Publicar**, arriba a la derecha en el editor y en la vista previa.
2. Si hay algo que impide responder, sale una lista. Pulsa cada cosa para ir a su sitio, corrígela y vuelve a pulsar **Publicar**.
3. Cuando no quede nada, pulsa **Publicar** debajo del título.
4. Copia la dirección y dásela a quien tenga que responder. Hay [más formas de compartirlo](sharing.md): con un código QR, con una dirección corta o dentro de otra web.

La dirección es la misma siempre, aunque publiques el formulario más veces.

Si lo empezaste [con una plantilla](editor.md#con-una-plantilla) y todavía hay algo entre corchetes, la página de publicar dice dónde. Puedes publicar igual, pero se leerá tal cual.

Si una pregunta parece pedir una contraseña, una clave o un PIN, la página de publicar lo dice. Nadie debería escribir eso en un formulario: las respuestas las lee quien lo creó, y cualquiera con quien lo comparta. Además, quien lo reciba puede
pensar que es [un engaño y avisar](answering.md#si-parece-un-engaño). Si no es eso lo que preguntas, publícalo igual.

Si pide datos de quien responde, como su nombre o su correo, y no pone [para qué son ni cuánto tiempo se guardan](editor.md#si-pide-datos-de-una-persona), también lo dice, con un enlace para escribirlo. Mira cómo se llaman las preguntas,
así que se le puede pasar alguna.

Si es [un cuestionario](quizzes.md#antes-de-publicar), también dice qué puede faltar para la nota.

Si está [en varios idiomas](editor.md#traducirlo-a-otros-idiomas), con esa dirección cada persona lo ve en el de su navegador. Para que se abra en uno concreto, por ejemplo en un correo escrito en inglés,
añade al final `?lang=en`. Si a un idioma le falta algo, la página de publicar te lo dice, pero puedes publicar igual.

En la misma página, a la derecha, pone quién va a poder responder, si el formulario sale en la página de inicio y si se avisa a alguien por correo
de cada respuesta. Lo primero se cambia en [Ajustes](settings.md), y los avisos, en [Personas](people.md#recibir-un-aviso-cuando-lleguen-respuestas).

## Cambiarlo después

Puedes seguir editándolo cuando quieras. **Lo que cambias no se ve hasta que vuelves a publicar.**

Al publicar otra vez, la página dice qué cambia: qué preguntas son nuevas, cuáles dicen otra cosa y cuáles se quitan. Las respuestas que ya
tienes se quedan como están, y nadie tiene que volver a responder. Si lo habéis cambiado [entre varias personas](people.md#editarlo-entre-varias-personas), pone también quién ha hecho cada cosa, y si alguien lo está editando en ese momento.

![La página Publicar: dice qué pregunta ha cambiado, quién lo ha hecho y qué pasa con las once respuestas que ya hay](../images/publish.png)

| Si | En las respuestas que ya tienes |
|---|---|
| Añades una pregunta | Sale sin responder |
| Cambias el texto de una pregunta | Lo respondido es lo mismo. En la tabla se lee el texto nuevo |
| Quitas una pregunta | Se conserva lo que te respondieron |
| Cambias sólo la ayuda | Nada. Se puede hacer [desde las dudas](doubts.md#que-no-vuelvan-a-preguntarlo), sin publicar lo demás |
| Cambias la correcta, en un cuestionario | Lo respondido es lo mismo, y eliges si [se corrige otra vez](correcting.md#cambiar-la-respuesta-correcta) |

Quien esté rellenando el formulario en ese momento puede terminar con las preguntas que tiene delante.

Publicar no cambia los ajustes: si el formulario [está cerrado](settings.md#dejar-de-recibir-respuestas), sigue cerrado.

> [!TIP]
> Si vas a preguntar otra cosa, no cambies el texto de una pregunta que ya tiene respuestas: elimínala y añade una nueva. Así no se mezclan.

## Volver a una versión anterior

Cada vez que publicas se guarda otra versión, y las de antes no se pierden. En **Publicar**, a la derecha, pulsa **Ver las versiones**: salen desde la última, con quién publicó cada una, cuándo y qué cambió.

![La página Versiones: de cada una pone quién la publicó, cuándo y qué cambió, y se puede recuperar o ver](../images/versions.png)

- **Recuperar** pone en el editor lo que decía esa versión. Quien responde no nota nada hasta que lo publiques, y antes puedes cambiar lo que quieras. Si tenías algo sin publicar, te avisa de que se pierde.
- **Ver** la abre como la vista previa, para recordar cómo era.
- **Deshacer el cambio** sale en las que sólo cambiaron la ayuda, [desde las dudas](doubts.md#que-no-vuelvan-a-preguntarlo). Vuelve a poner lo de antes y lo publica en el momento. Lo que se haya publicado después se queda como está.

Al publicar puedes escribir una **nota**, como «Añadimos el turno de tarde». Sale aquí, y sólo la leen las personas que editan el formulario.

La versión que está **en uso** también se puede recuperar: así se deja el editor como está lo publicado, si has empezado a cambiar algo y te arrepientes.

Una versión no guarda los [ajustes](settings.md) ni las respuestas. Al recuperar una, siguen como están.

## Guardar la definición en un fichero

**Descargar la definición**, también en **Publicar**, da un fichero con las páginas y las preguntas, con sus imágenes y sin respuestas. Sirve para guardarlo, o para
[crear otro formulario](editor.md#crear-uno) con él, en este Kadu Forms o en el de otra universidad.

# Compartir un formulario

Cómo llevarlo a quien tiene que responderlo: con su dirección, con un código QR, por correo, en papel, con un enlace que ya trae algo respondido o dentro de otra web. Y a quien quiera hacer uno igual, [como plantilla](#como-plantilla). Está todo en la pestaña **Compartir**, que
sólo ve quien [puede editar](people.md) el formulario.

![La página Compartir: arriba, la dirección, la dirección corta y el código QR; debajo, un enlace con una pregunta ya respondida, las invitaciones por correo, la hoja en blanco, el código para otra web, el modo presentación y el enlace de plantilla](../images/share.png)

Arriba pone quién va a poder responder. Míralo antes de compartirlo: se cambia en [Ajustes](settings.md#quién-puede-responder).

**Un borrador no se puede compartir,** porque su dirección todavía no lleva a ningún sitio. Si quieres repartirla antes de recibir respuestas, elige en Ajustes
[cuándo se abre](settings.md#abrir-y-cerrar-en-una-fecha) y publícalo: hasta ese día, quien entre lee la fecha.

## La dirección

Pulsa **Copiar** y pégala en un correo, en un mensaje o en una página.

**Para dictarla o ponerla en un cartel,** pulsa **Crear una dirección corta**. Termina en siete letras y números que no se confunden entre sí: no hay ceros, unos, íes, oes ni eles. No cambia
nunca, y la otra sigue valiendo.

## El código QR

Lleva a la dirección del formulario, y se lee con la cámara de un móvil. Se descarga de dos formas:

| Fichero | Para qué |
|---|---|
| PNG | Un documento, una presentación o un cartel hecho en casa |
| SVG | La imprenta: se amplía lo que haga falta sin perder nitidez |

- **Pruébalo con tu móvil antes de imprimirlo.** Y en papel, no lo hagas de menos de dos centímetros.
- **No le quites el borde blanco,** ni cambies sus colores: algunos móviles dejarían de leerlo.
- Pon también la dirección corta debajo, para quien no pueda usar la cámara.

Si un día cambias la dirección del formulario, el código que ya has impreso [sigue llevando a él](editor.md#los-datos-del-formulario).

## En una clase o una reunión

Pulsa **Presentar**: se proyectan el código QR y la dirección corta, y después los resultados de cada pregunta según van llegando. Se explica en [su página](presenting.md).

## Por correo

Pulsa **Invitar** para escribir a muchas personas a la vez, saber cuántas han respondido y recordárselo a las que faltan. Se explica en [su página](inviting.md).

## En papel

Pulsa **Imprimir en blanco** para repartirlo a quien no va a responder con un ordenador. Se explica en [su página](printing.md).

## Como plantilla

Para que otras personas tengan un formulario como el tuyo, cada una con sus respuestas aparte. En **Como plantilla**, pulsa **Crear el enlace** y envíaselo.

Quien lo abre entra con su cuenta, ve quién lo comparte y puede probar el formulario. Con **Hacer mi copia** se crea un borrador suyo, y desde ese momento son dos formularios: lo que cambie en uno no cambia el otro.

- **Se copian** las páginas, las preguntas, el aspecto y los idiomas, como están en la última versión que has publicado. También si el formulario está cerrado.
- **No se copian** las respuestas, las personas ni los ajustes. Sólo se conserva [que no lo responda nadie](delivering.md), si es de esos. Donde ponía tu unidad y tu contacto pone `[Tu unidad]` y `[tu correo]`, para que cada cual escriba los suyos.
- **Si es [un cuestionario](quizzes.md),** quien lo abra ve también las respuestas correctas.
- **Si no puede crear formularios,** lo ve pero no se lo puede copiar, y se le dice a quién pedir permiso.

**Anular el enlace** hace que deje de valer para siempre. Las copias que ya se han hecho siguen igual, y puedes crear otro enlace.

> Para llevarlo a otra universidad, [descarga su definición](publishing.md#guardar-la-definición-en-un-fichero): este enlace pide una cuenta de la tuya.

## Un enlace con respuestas ya puestas

Sirve para no preguntar lo que ya sabes. Por ejemplo, un enlace para cada campus, con el campus ya elegido, y así cada uno pone en su puerta su propio código QR.

1. En **Enlace con respuestas ya puestas**, elige la pregunta y pulsa **Añadir**.
2. Respóndela. Puedes añadir más.
3. Copia el **Enlace**, o descarga **Su QR**.

Quien lo abre lee cuáles de sus respuestas venían ya puestas, **y las puede cambiar**. Si no quieres que se cambien, no te sirve un enlace.

> [!WARNING]
> Lo que pongas se lee en el propio enlace. No escribas en él datos personales, sobre todo si lo vas a publicar.

- El enlace no se guarda en ningún sitio: si vas a volver a usarlo, apúntatelo.
- Se pueden poner todas las preguntas menos las de adjuntar un fichero, las tablas, los horarios, las que se calculan y las de aceptar un texto, que sólo puede aceptar cada persona.
- Si después cambias el formulario, lo que el enlace diga de una pregunta o una opción que ya no está no se tiene en cuenta.
- Si alguien abre un enlace, no termina y abre otro, vale lo que diga el último. Lo demás que haya escrito se conserva.
- **Para hacer cientos,** uno por cada fila de una hoja de cálculo, los puede escribir un programa: [así son](../development/form-format.md#un-enlace-con-respuestas).

## Dentro de otra web

Para que se responda en una página que ya tienes, como la de tu departamento, copia el **Código** y pégalo donde quieras que salga. En los gestores de páginas suele llamarse «HTML» o
«código incrustado». Si el tuyo no lo admite, pon un enlace a la dirección.

En **Cómo queda** hay una muestra. Es del formulario de verdad, así que ahí no se puede rellenar.

- **La altura** es el número de `height`, al final del código. Lo que no cabe se ve moviéndose dentro del marco.
- **Se ve como el formulario,** con su aspecto, y no con el de la otra web. Arriba queda el nombre de la universidad, y abajo pone que es ella quien recibe lo que se responde.
- **Si el formulario pide la cuenta,** dentro de otra web sólo sale de qué es y un botón que lo abre en otra pestaña. Nadie debe escribir la contraseña de la universidad dentro de una página que no es la
  suya. Lo mismo pasa con uno que [rellena la unidad](delivering.md) para cada persona.
- **Los documentos** que da al enviarlo se abren en otra pestaña.
- Lo mismo se puede hacer con un enlace que lleva respuestas: añade al final de la dirección que hay en el código lo que va detrás de `#` en el enlace, también con `#`.

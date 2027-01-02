# El formato de un formulario

Un formulario es un documento JSON. El editor, la exportación, la importación y la base de datos usan este mismo formato. Se descarga en
«Publicar», siempre con las propiedades en el mismo orden, y se carga en «Crear formulario».

> [!WARNING]
> Hasta la versión 1.0, el formato puede cambiar.

## Un ejemplo

```json
{
  "schemaVersion": 1,
  "language": "es",
  "title": "Préstamo de material audiovisual",
  "pages": [
    {
      "id": "loan",
      "title": "El préstamo",
      "blocks": [
        {
          "id": "activity",
          "title": "La actividad",
          "questions": [
            {
              "id": "people",
              "type": "number",
              "label": "¿Cuántas personas participan?",
              "help": "Entre 1 y 200, contando a quienes organizan.",
              "required": true,
              "min": 1,
              "max": 200,
              "message": "Para más de 200 personas, escríbenos."
            },
            {
              "id": "items",
              "type": "choices",
              "label": "¿Qué necesitas?",
              "options": [
                { "id": "camera", "label": "Cámara de vídeo", "description": "Con trípode y batería" },
                { "id": "other", "label": "Otro", "asksWhich": true }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

Otro más largo, con todos los tipos de pregunta, está entre
[los ejemplos](https://github.com/kadulabs/kforms/blob/main/examples/material-audiovisual.json).

## El formulario, las páginas y los bloques

Un formulario tiene páginas, que tienen bloques, que tienen preguntas.

| Propiedad | Dónde | Qué es |
|---|---|---|
| `schemaVersion` | Formulario | La versión de este formato, que es `1` |
| `language` | Formulario | El idioma de sus textos: `es`, `es-MX`… |
| `title` | Todos | El título. En un bloque se puede omitir, y en una página se puede dejar en blanco si es la única |
| `summary` | Formulario | Una línea, para elegirlo en una lista. Se puede omitir |
| `description` | Todos | Un texto que explica de qué va. Se puede omitir |
| `moreHelp` | Página y bloque | Lo que sólo necesitan algunas personas. Sale cerrado, y se lee al pulsar «Más ayuda». Se puede omitir |
| `responsible` | Formulario | La unidad que lo gestiona. Se puede omitir |
| `audience` | Formulario | A quién va dirigido. Se puede omitir |
| `contact` | Formulario | Dónde preguntar: un correo, un teléfono… Se puede omitir |
| `purpose` | Formulario | Para qué son los datos que pide. Se puede omitir |
| `retention` | Formulario | Cuánto tiempo se guardan. Es sólo lo que se lee: no elimina nada. Se puede omitir |
| `numbered` | Formulario | Con `true`, quien responde ve el número de cada pregunta delante de su texto. Se puede omitir |
| `hideSteps` | Formulario | Con `true`, quien responde no ve qué páginas hay, sólo cuántas preguntas. Se puede omitir |
| `shuffle` | Bloque | Con `true`, cada persona ve sus preguntas en un orden distinto. Se puede omitir |
| `quiz` | Formulario | Con `true` es un cuestionario: sus preguntas pueden tener puntos y respuestas correctas. Está explicado en [Los cuestionarios](#los-cuestionarios). Se puede omitir |
| `request` | Formulario | Con `true` es una solicitud: alguien revisa cada envío, y lo acepta o no. Está explicado en [Las solicitudes](#las-solicitudes). Se puede omitir |
| `requestStates` | Formulario | Los estados de una solicitud que no se llaman como siempre, o que son más de uno. Está explicado en [Los estados propios](#los-estados-propios). Se puede omitir |
| `look` | Formulario | Sus colores, sus imágenes y cómo es su portada. Está explicado en [El aspecto](#el-aspecto). Se puede omitir |
| `translations` | Formulario | Sus textos en otros idiomas. Está explicado en [Los idiomas](#los-idiomas). Se puede omitir |
| `pages`, `blocks`, `questions` | Uno en cada nivel | Lo que hay dentro, en orden |
| `team` | Formulario | Lo que rellena la unidad en cada envío, cuando ya ha llegado. Está explicado en [Lo que rellena la unidad](#lo-que-rellena-la-unidad). Se puede omitir |
| `letters` | Formulario | Los documentos que se escriben con cada envío. Está explicado en [Los documentos con los datos puestos](#los-documentos-con-los-datos-puestos). Se puede omitir |
| `image` | Bloque, pregunta y opción | Una imagen. Está explicado en [Las imágenes](#las-imágenes). Se puede omitir |
| `video` | Bloque y pregunta | Un vídeo. Está explicado en [Los vídeos](#los-vídeos). Se puede omitir |
| `documents` | Bloque y pregunta | Lo que se da a descargar. Está explicado en [Los documentos para descargar](#los-documentos-para-descargar). Se puede omitir |
| `format` | Todos, y las opciones | Cómo se ven sus textos. Está explicado en [El formato de los textos](#el-formato-de-los-textos). Se puede omitir |
| `showIf` | Página, bloque y pregunta | Lo que hay que responder antes para que aparezca. Se puede omitir |
| `notice` | Bloque | Con `"warning"` es un aviso. Con `"stop"`, quien lo ve no puede seguir. Está explicado en [Lo que ve cada persona](#lo-que-ve-cada-persona). Se puede omitir |
| `goTo` | Página | La página a la que se va al acabar esta, en lugar de la siguiente. Se puede omitir |
| `id` | Páginas, bloques, preguntas y opciones | Su identificador |

**Los identificadores** llevan minúsculas, números y guiones. Los elige quien escribe el fichero, y el editor los pone al azar, como
`q-x7k2m9pt`. Cada respuesta se guarda con el de su pregunta, así que el texto se puede cambiar y el identificador, no. No se repiten en todo
el formulario. Los de las opciones, sólo tienen que ser distintos dentro de su pregunta.

## Las preguntas

Todas tienen estas propiedades:

| Propiedad | Qué es |
|---|---|
| `id` | Su identificador |
| `type` | El tipo, de los de la tabla siguiente |
| `label` | La pregunta |
| `help` | Una explicación que se ve antes de responder. Se puede omitir |
| `moreHelp` | Lo que sólo necesitan algunas personas, como un caso dudoso. Sale cerrado, y se lee al pulsar «Más ayuda». Se puede omitir |
| `format` | Cómo se ven `label`, `help` y `moreHelp`. Está explicado en [El formato de los textos](#el-formato-de-los-textos). Se puede omitir |
| `image` | Una imagen, que se ve antes de responder. Está explicado en [Las imágenes](#las-imágenes). Se puede omitir |
| `video` | Un vídeo, que está en otra web. Está explicado en [Los vídeos](#los-vídeos). Se puede omitir |
| `documents` | Lo que se da a descargar antes de responder, como un modelo que hay que rellenar. Está explicado en [Los documentos para descargar](#los-documentos-para-descargar). Se puede omitir |
| `required` | Con `true`, hay que responderla |
| `requiredIf` | Lo que hay que responder antes para que haga falta responderla. Se escribe como `showIf`. Con `required`, no cuenta. Se puede omitir |
| `message` | Lo que se dice cuando la respuesta se pasa de un límite, en lugar del texto habitual |
| `showIf` | Lo que hay que responder antes para que aparezca. Está explicado en [Lo que ve cada persona](#lo-que-ve-cada-persona). Se puede omitir |
| `fixed` | Con `true`, se queda en su sitio aunque su bloque tenga `shuffle` |
| `points` | En un cuestionario, los puntos que vale. Sólo la tienen `text`, `number`, `date`, `file`, `choice`, `choices`, `yes-no`, `matrix` y `ranking`. Se puede omitir |
| `answerKey` | En un cuestionario, cuál es la respuesta correcta y qué se dice de ella. Está explicado en [Los cuestionarios](#los-cuestionarios). Se puede omitir |
| `told` | Con `true`, en una pregunta de `team`, quien respondió lee su respuesta. Está explicado en [Lo que rellena la unidad](#lo-que-rellena-la-unidad). Se puede omitir |
| `forStates` | En una pregunta de `team` de una solicitud, los estados para los que es. Está explicado en [Lo que rellena la unidad](#lo-que-rellena-la-unidad). Se puede omitir |

Y cada tipo añade las suyas, que se pueden omitir, salvo `options`, `rows` y `columns`:

| `type` | Qué se responde | Propiedades | La respuesta que se guarda |
|---|---|---|---|
| `text` | Un texto. Con `multiline`, de varias líneas | `multiline`, `minLength`, `maxLength`, `pattern`, `calculation` | `"Muestra de cortos"` |
| `number` | Un número, sin decimales si no se dice cuántos | `min`, `max`, `decimals`, `unit`, `calculation` | `25` |
| `date` | Un día | `min`, `max`, `calculation` | `"2027-03-15"` |
| `time` | Una hora del día, de `00:00` a `23:59` | `min`, `max`, `calculation` | `"09:30"` |
| `email` | Una dirección de correo | `pattern` | `"ines@example.org"` |
| `phone` | Un teléfono: de España, o de otro país con su prefijo | | `"600123456"`, `"+351912345678"` |
| `web` | La dirección de una página | | `"https://www.example.org"` |
| `identity` | Un documento de identidad de España: DNI o NIE | `passport` | `"12345678Z"` |
| `postcode` | Un código postal de España | | `"47001"` |
| `iban` | El número de una cuenta del banco, de cualquier país que use el IBAN | | `"ES9121000418450200051332"` |
| `choice` | Una opción, a la vista o en una lista que se despliega | `options`, `optionsBy`, `dropdown`, `shuffleOptions`, `expected`, `goTo` | `{ "option": "camera" }` |
| `choices` | Varias opciones, a la vista o en una lista en la que se buscan | `options`, `optionsBy`, `dropdown`, `minChoices`, `maxChoices`, `shuffleOptions`, `expected` | `[{ "option": "camera" }]` |
| `yes-no` | Sí o no | `goTo` | `true` |
| `consent` | Una casilla para aceptar un texto | | `true` |
| `rating` | Un nivel, del 1 al que se diga | `levels`, `symbol`, `lowLabel`, `highLabel`, `goTo` | `4` |
| `nps` | Un número del 0 al 10: si se recomendaría | `lowLabel`, `highLabel`, `goTo` | `9` |
| `matrix` | Una opción en cada fila, con las mismas opciones en todas | `rows`, `options` | `{ "sound": "good" }` |
| `ranking` | Todas las opciones, en orden | `options`, `shuffleOptions` | `["evening", "morning"]` |
| `schedule` | Las mismas horas cada semana, desde un día hasta otro. Está explicado en [Los horarios](#los-horarios) | `min`, `max`, `days`, `earliest`, `latest`, `daysOff` | `{ "from": "2027-02-01", "to": "2027-05-31", "slots": [{ "day": 1, "start": "10:00", "end": "12:00" }] }` |
| `table` | Las filas que hagan falta, con las mismas columnas en todas. Está explicado en [Las tablas](#las-tablas) | `columns`, `minRows`, `maxRows`, `rowName` | `[{ "what": "Tren", "cost": 45.5 }]` |
| `file` | Uno o varios ficheros | `kinds`, `maxFiles`, `maxSize` | `[{ "id": "0b9c…", "name": "carta.pdf", "size": 318000 }]` |

Un texto sin `maxLength` admite 10 000 caracteres.

**`pattern`** dice cómo tiene que ser lo que se escribe: `{ "rule": "starts", "texts": ["TFG-", "TFM-"] }`. Da igual en mayúsculas o en minúsculas.

| `rule` | Qué se admite |
|---|---|
| `digits` | Sólo cifras. Se guardan sin los espacios, los puntos ni los guiones que se escriban entre ellas. No lleva `texts` |
| `starts` | Lo que empieza por alguno de `texts` |
| `ends` | Lo que acaba en alguno de ellos. Es la única que puede tener `email` |
| `has` | Lo que lleva alguno de ellos |
| `lacks` | Lo que no lleva ninguno |

`texts` tiene 20 como máximo, de 100 caracteres cada uno. En `email`, `@example.org` es sólo ese dominio, y `example.org`, también los que están dentro de él, como `alumnos.example.org`.

En `number`, `unit` es lo que se lee detrás del número, como `€`, `%` u `horas`, con 20 caracteres como máximo. No forma parte de la respuesta, que sigue siendo un número.

**`phone`, `web`, `identity`, `postcode` e `iban`** se pueden escribir con espacios, puntos o guiones, y en minúsculas. Se guardan siempre igual: sin esos signos, en mayúsculas, y la página con su `https://`. Se comprueba la letra del
documento y los dos dígitos de control del IBAN. Con `passport`, `identity` admite también el número de un pasaporte, del que sólo se mira que lo pueda ser.

En `consent`, el texto que se acepta va en `help`, y `label` es lo que se lee junto a la casilla. Sin marcarla no hay respuesta: nunca se guarda `false`. Con qué texto se aceptó lo dice la versión del formulario que se respondió.

En `rating`, `levels` va de 2 a 10, y son 5 si no se dice. `symbol` puede ser `star`, `heart` o `number`. `lowLabel` y `highLabel` dicen qué significan el primero y el
último.

**Las opciones** tienen `id`, `label` y, si hace falta, `description`. En `choice` y `choices` pueden tener otras. Con `asksWhich`, quien la elige tiene que escribir cuál, y la respuesta
lleva ese texto: `{ "option": "other", "text": "Un trípode" }`. Con `above` a `none` es «Ninguna de las anteriores», y a `all`, «Todas las anteriores»: en `choices` no se
puede marcar con otra. También pueden tener una `image`, que no se ve si la pregunta lleva `dropdown`, y `onlyWith`, si [dependen de otra respuesta](#lo-que-ve-cada-persona).

Con `places` sólo pueden elegir esa opción tantas personas como diga, de 1 a 100.000: `{ "id": "monday", "label": "Lunes", "places": 20 }`. Cuentan los envíos que hay, sin los que se han denegado o retirado, y el límite es el de la
versión publicada. En el formulario que se está respondiendo, `places` dice cuántas quedan, y puede ser 0. En las preguntas de la unidad no hace nada.

Con `expected` se espera un envío que elija cada opción, sin contar las que llevan `asksWhich` o `above`, y se sabe cuáles faltan. Con `any`, cada una la pueden elegir varias personas. Con `once`, sólo una: la que ya ha llegado no se puede
elegir, como si tuviera una sola plaza, y en el formulario que se está respondiendo lleva `places` a 0.

Con `shuffleOptions`, cada persona ve las opciones en un orden distinto. Las que llevan `asksWhich` o `above` no se mueven de su sitio.

En `matrix`, `rows` y `options` sólo tienen `id` y `label`, y las opciones son 7 como máximo. La respuesta lleva, por cada fila, la opción elegida, con los
identificadores de las dos. Con `required` hacen falta todas las filas; sin él, puede haber filas sin responder. En `ranking`, la respuesta lleva todos los
identificadores, del primero al último.

En `file`, `kinds` dice de qué tipo pueden ser los ficheros. Sin ella vale cualquiera, menos los programas, que no se admiten nunca. El tipo se mira por el final del nombre:

| En `kinds` | Finales |
|---|---|
| `pdf` | `.pdf` |
| `document` | `.doc`, `.docx`, `.odt`, `.rtf`, `.txt` |
| `sheet` | `.xls`, `.xlsx`, `.ods`, `.csv` |
| `slides` | `.ppt`, `.pptx`, `.odp` |
| `image` | `.jpg`, `.jpeg`, `.png`, `.heic`, `.heif`, `.webp`, `.gif` |
| `audio` | `.mp3`, `.m4a`, `.wav`, `.ogg`, `.oga`, `.opus`, `.aac`, `.flac` |
| `video` | `.mp4`, `.mov`, `.m4v`, `.webm`, `.mkv`, `.avi` |
| `archive` | `.zip`, `.7z`, `.rar`, `.tar`, `.gz`, `.tgz` |

`maxFiles` es cuántos ficheros se admiten: 1 si no se dice, y hasta 10. `maxSize` es lo que puede ocupar cada uno, en megabytes: 10 si no se dice, y hasta 100. Cada instalación
puede tener un máximo más bajo. La respuesta lleva el identificador de cada fichero, que ya está en el servidor, su nombre y su tamaño en bytes.

## Las tablas

En `table`, quien responde añade las filas que necesita: una por cada gasto, por cada autor o por cada asignatura.

```json
{
  "id": "costs",
  "type": "table",
  "label": "Los gastos del viaje",
  "rowName": "gasto",
  "maxRows": 20,
  "columns": [
    { "id": "what", "type": "text", "label": "Concepto", "required": true },
    { "id": "day", "type": "date", "label": "Fecha" },
    { "id": "cost", "type": "number", "label": "Importe", "decimals": 2, "unit": "€", "required": true }
  ]
}
```

| Propiedad | Qué es |
|---|---|
| `columns` | Las columnas, 10 como máximo |
| `rowName` | Lo que es cada fila, en singular y con 40 caracteres como máximo. Se lee en «Añadir gasto» y en «Gasto 1». Sin ella, es una fila |
| `minRows` | Cuántas filas hacen falta si se responde. Sin `required`, la tabla se puede dejar en blanco |
| `maxRows` | Cuántas se admiten. Sin ella, 100, que es lo máximo |

Cada columna tiene `id`, que no se repite en la tabla, `type`, `label` y, si hace falta, `required`. Es como una pregunta de ese tipo, con menos propiedades:

| `type` | Qué más puede tener |
|---|---|
| `text` | `calculation` |
| `number` | `min`, `max`, `decimals`, `unit`, `calculation` |
| `date` | `min`, `max`, `calculation` |
| `time` | `min`, `max`, `calculation` |
| `choice` | `options`, que es obligatoria. Cada opción tiene sólo `id` y `label` |
| `email` | |
| `phone` | |
| `web` | |
| `identity` | `passport` |
| `postcode` | |
| `iban` | |

`min` y `max` son un valor fijo: no dependen de otra respuesta. Un texto tiene 500 caracteres como máximo.

La respuesta es una lista de filas, y cada fila lleva lo que se ha escrito en cada columna, guardado como en la pregunta de su tipo. Lo que se ha dejado en blanco no está, y una fila que está toda en blanco, tampoco. Una columna con
`required` sólo hace falta en las filas que se usan.

Una columna con `calculation` no la rellena nadie: sale en cada fila con [una fórmula](#lo-que-se-calcula), como en una pregunta. Ésta cuenta lo que se paga por ir en coche:

```json
{
  "id": "amount",
  "type": "number",
  "label": "Importe",
  "unit": "€",
  "decimals": 2,
  "calculation": { "formula": "if({transport:car}, {distance} * 0.26, {ticket})" }
}
```

- **Las otras columnas de la fila se nombran como si fueran preguntas:** `{distance}`, y `{transport:car}` para saber si se ha elegido una opción. Tienen que ir antes que la que se calcula.
- **También valen las preguntas que van antes de la tabla.** Si una se llama igual que una columna, es la columna.
- **En una fila en blanco no se calcula nada,** y sigue en blanco. Alguna columna de la tabla se tiene que rellenar.
- **No admite `canChange`:** quien responde no puede poner otra cosa.

## Los horarios

En `schedule`, quien responde dice desde qué día hasta cuál, y qué horas de cada semana. Las fechas salen solas: sirve para pedir un aula para una asignatura, o una pista para entrenar.

```json
{
  "id": "hours",
  "type": "schedule",
  "label": "Días y horas",
  "min": { "today": true, "plus": 7 },
  "max": "2027-06-30",
  "days": [1, 2, 3, 4, 5],
  "earliest": "08:00",
  "latest": "21:00",
  "daysOff": [
    { "id": "easter", "label": "Semana Santa", "from": "2027-03-22", "to": "2027-03-29" },
    { "id": "book-day", "label": "Día del Libro", "from": "2027-04-23" }
  ]
}
```

| Propiedad | Qué es |
|---|---|
| `min`, `max` | El primer día en que puede empezar y el último en que puede acabar. Como en `date`, pueden depender [de otra respuesta o del día](#un-límite-que-depende-de-otra-respuesta), y esa respuesta es la de una pregunta `date` |
| `days` | Los días de la semana que se pueden elegir, del 1, que es el lunes, al 7, que es el domingo. Sin ella, todos |
| `earliest` | La hora más temprana a la que puede empezar |
| `latest` | La hora más tarde a la que puede acabar |
| `daysOff` | Los días que no se cuentan, 60 como máximo. Cada uno tiene `id`, `label`, que es el motivo, `from` y, si son varios, `to`, que es el último |

La respuesta lleva los dos días y `slots`, las franjas de cada semana, de lunes a domingo y, en cada día, por su hora. Son 30 como máximo y no se pueden solapar. Entre los dos días no puede haber más de un año, y tiene que salir al menos
una fecha.

**Las fechas no están en la respuesta:** se calculan con ella y con los `daysOff` de la versión que se respondió.

## El formato de los textos

Un texto sólo tiene lo que dice. Cómo se ve va aparte, en `format`: para cada texto, una lista de marcas que dicen desde qué carácter hasta cuál.

```json
{
  "description": "Ten a mano, en PDF:\n- La carta del centro.\n- Tu expediente.\nLee antes las bases.",
  "format": {
    "description": [
      { "from": 12, "to": 18, "bold": true },
      { "from": 70, "to": 79, "link": "https://example.org/bases" }
    ]
  }
}
```

| Dónde | Qué textos pueden llevarlo |
|---|---|
| Formulario, página y bloque | `description` |
| Página y bloque | `moreHelp` |
| Pregunta | `label`, `help` y `moreHelp` |
| Opción de `choice`, `choices` y `ranking` | `label` y `description` |

| Propiedad de una marca | Qué es |
|---|---|
| `from`, `to` | El primer carácter, contando desde cero, y el siguiente al último. Se cuentan como en JavaScript: casi todos los emojis valen por dos |
| `bold`, `italic`, `underline` | Con `true`, negrita, cursiva o subrayado |
| `ink` | El color: `gray`, `red`, `orange`, `green`, `blue` o `purple`. Es un nombre porque cambia con el fondo, para que siempre se lea |
| `size` | `small` o `large`. En una opción no se admite |
| `link` | A dónde lleva: una dirección que empieza por `https://`, `http://` o `mailto:`. En una opción no se admite |
| `math` | Una fórmula, en LaTeX. Está explicado en [Las fórmulas](#las-fórmulas) |
| `ownLine` | Con `true`, la fórmula va en su propia línea. En una opción no se admite |

Las marcas no se pisan: si dos lo hacen, vale la que empieza antes. Lo que quede fuera del texto no cuenta.

**Las listas están en el texto.** En `description` de un formulario, una página o un bloque, en `help` y en `moreHelp`, las líneas que empiezan por `-` y un espacio salen con puntos, y las que empiezan por `1.` y un espacio, con números.

**Una dirección completa** se puede pulsar aunque no tenga marca.

### Las fórmulas

Una fórmula es una marca con `math`. Se dibuja en el lugar del trozo de texto que cubre, y ese trozo es cómo se lee:

```json
{
  "label": "¿Cuánto es 1 entre 2 más 1 entre 3?",
  "format": {
    "label": [{ "from": 11, "to": 34, "math": "\\frac{1}{2} + \\frac{1}{3}" }]
  }
}
```

Quien no la ve oye «1 entre 2 más 1 entre 3», que es también lo que sale en la tabla de respuestas, en las descargas y en los correos. Por eso el texto no puede quedarse vacío, y tiene que decir lo mismo que la fórmula.

- El LaTeX tiene 1000 caracteres como máximo, y va sin `$`. Se admite lo que entiende [Temml](https://temml.org/docs/en/supported), menos los enlaces y lo que carga cosas de fuera.
- Se añaden los nombres en castellano: `\sen`, `\tg`, `\arcsen`, `\arctg`, `\senh`, `\tgh`, `\cotg`, `\cosec`, `\mcd` y `\mcm`. `\lim`, `\max`, `\min` e `\inf` salen con su tilde.
- Un `%` es un tanto por ciento, y no el comienzo de un comentario.
- Una marca con `math` no tiene más propiedades que `ownLine`: las demás se ignoran.
- Si algo está mal escrito, el fichero se admite, y en lugar de la fórmula se ve cómo se lee.

## Las imágenes

`image` dice qué imagen es y cómo se ve:

```json
{
  "id": "room",
  "type": "text",
  "label": "¿Dónde pondrías la zona de estudio?",
  "image": {
    "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    "width": 1600,
    "height": 900,
    "alt": "Plano de la planta baja, con la entrada a la izquierda"
  }
}
```

| Propiedad | Qué es |
|---|---|
| `sha256` | La huella SHA-256 de su contenido. Dice cuál es, así que la misma imagen sólo se guarda una vez |
| `width`, `height` | Su tamaño, en píxeles. Con él se le guarda el sitio mientras llega |
| `alt` | Lo que se ve en ella, para quien no la ve |
| `decorative` | Con `true` es sólo un adorno: quien no la ve no se pierde nada, y no hace falta `alt` |
| `wide` | Con `true` se ve de lado a lado. Sin ella, pequeña |

En un bloque y en una pregunta hace falta `alt` o `decorative`. En una opción no están `decorative` ni `wide`, y `alt` se puede omitir, porque la opción ya
tiene su texto.

**El contenido** no está ahí: está en la base de datos, con su huella. En el fichero que se descarga sí va, al final, en `images`, para que el
fichero valga en otra instalación:

```json
{
  "schemaVersion": 1,
  "title": "…",
  "pages": [],
  "images": {
    "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08": "data:image/webp;base64,…"
  }
}
```

Pueden ser JPG, PNG o WebP, de 5 MB como máximo. Al cargar un fichero se comprueba que no falte ninguna y que cada una sea la de su huella.

## Los vídeos

`video` dice dónde está y de qué trata. Kadu Forms no guarda ninguno:

```json
{
  "video": {
    "url": "https://video.example.org/edificio.mp4",
    "title": "Un paseo por el edificio",
    "transcript": "El edificio nuevo abre en septiembre."
  }
}
```

| Propiedad | Qué es |
|---|---|
| `url` | Su dirección entera. Tiene que empezar por `https://` |
| `title` | De qué trata. Se lee a su lado |
| `transcript` | Lo que se dice en él, para quien no puede oírlo. Se puede omitir |

Según la dirección se ve de una manera o de otra:

| Dirección | Cómo se ve |
|---|---|
| De un vídeo de YouTube o de Vimeo, tal como se copia de su página | En el formulario, con el reproductor de esa web |
| De un fichero `.mp4`, `.m4v`, `.webm` u `.ogv` | En el formulario, con el reproductor del navegador |
| Cualquier otra | En otra pestaña |

## Los documentos para descargar

`documents` es una lista, de cinco como máximo en cada sitio. Como con las imágenes, la definición dice cuáles son y no los lleva dentro:

```json
{
  "documents": [
    {
      "id": "model",
      "title": "Modelo de carta de aceptación",
      "name": "carta-de-aceptacion.docx",
      "size": 2354,
      "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
    }
  ]
}
```

| Propiedad | Qué es |
|---|---|
| `id` | Su identificador. Con él se sabe de cuál es cada traducción |
| `title` | Qué es. Es lo que se pulsa para descargarlo, y lo único que se traduce |
| `name` | El nombre del fichero, con su terminación |
| `size` | Lo que ocupa, en bytes. 10 MB como máximo |
| `sha256` | La huella SHA-256 de su contenido |

Puede ser de cualquier tipo, menos un programa. En el fichero que se descarga, el contenido va al final, en `documents`, igual que el de las
imágenes en `images`: la huella y una dirección `data:`.

## El aspecto

`look` dice cómo se ve el formulario. Sin él, se ve con el color de la universidad:

```json
{
  "look": {
    "theme": "own",
    "color": "#2b50ec",
    "backdrop": "soft",
    "cover": "top",
    "banner": {
      "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
      "width": 1600,
      "height": 900,
      "decorative": true,
      "focus": "bottom-right"
    }
  }
}
```

Todas las propiedades se pueden omitir:

| Propiedad | Qué es |
|---|---|
| `theme` | `sea`, `forest`, `sand`, `brick`, `plum`, `slate`, `sun` y `night` son los de Kadu Forms. Con `own`, sale de `color` |
| `color` | El color, con almohadilla y seis cifras en minúsculas. Sólo se usa si el tema es `own` |
| `backdrop` | Lo que hay detrás de las preguntas si el tema es `own`: `grey`, `soft` o `deep`. Sin ella, `soft`, que es el color muy aclarado |
| `cover` | Dónde se lee de qué va el formulario. Sin ella, `column` |
| `banner` | La imagen de cabecera, que va con el título |
| `logo` | El logotipo del formulario. El de la universidad sale siempre en su sitio, y no se dice aquí |
| `background` | La imagen que hay alrededor de las preguntas en una pantalla ancha |

| `cover` | Cómo es la portada |
|---|---|
| `column` | Al lado de las preguntas |
| `top` | Encima de ellas |
| `page` | En una página aparte, antes de la primera |
| `title` | Sólo se ve el título. El resto sale al pulsarlo, y la imagen de cabecera no se ve |

Las tres imágenes llevan `sha256`, `width` y `height`, como [las demás](#las-imágenes), y su contenido se guarda y se descarga con ellas:

| Propiedad | Dónde | Qué es |
|---|---|---|
| `sha256` | Las tres | La huella de su contenido |
| `width` | Las tres | Cuánto mide de ancho, en píxeles |
| `height` | Las tres | Cuánto mide de alto, en píxeles |
| `alt` | `banner` y `logo` | Lo que se ve o lo que pone, para quien no la ve. En `logo` se puede omitir si dice lo mismo que el título |
| `decorative` | `banner` | Con `true` es sólo un adorno. En `banner` hace falta esta o `alt`, si se ve |
| `focus` | `banner` | La parte que no se puede perder al recortarla: `top-left`, `top`, `top-right`, `left`, `right`, `bottom-left`, `bottom` o `bottom-right`. Sin ella, el centro |
| `onDark` | `logo` | Con `true` se ve sobre una placa oscura |

Un color que no se leería sobre blanco vale: el texto y los bordes usan uno más oscuro. Quien responde puede cambiar los colores con las
[ayudas de lectura](../guide/answering.md#leerlo-mejor), y lo que elige va antes que `look`.

## Los idiomas

Los textos van en el idioma que dice `language`. En `translations` pueden estar también en otros, cada uno con su código: `en`, `ca`, `pt-BR`, `ca-valencia`…

```json
{
  "language": "es",
  "title": "Jornadas de puertas abiertas",
  "translations": {
    "en": {
      "offered": true,
      "texts": {
        "title": { "text": "Open days", "from": "Jornadas de puertas abiertas" },
        "who.label": { "text": "Who is coming with you?" },
        "who.options.nobody.label": { "text": "Nobody" }
      }
    }
  }
}
```

| Propiedad | Qué es |
|---|---|
| `offered` | Con `true`, quien responde lo puede elegir. Sin ella se está traduciendo, y no lo ve nadie |
| `texts` | Cada texto traducido, por el sitio en el que está |
| `text` | Lo que dice en ese idioma |
| `format` | Cómo se ve, como en [El formato de los textos](#el-formato-de-los-textos). El del original no vale, porque sus palabras son otras. Se puede omitir |
| `from` | Lo que decía el original cuando se tradujo. Si ahora dice otra cosa, hay que volver a mirarlo. Quien responde no lo recibe. Se puede omitir |

El sitio de un texto es el identificador de lo que lo tiene y el nombre de la propiedad:

| Sitio | Qué texto es |
|---|---|
| `title`, `summary`, `description`, `audience`, `responsible`, `contact`, `purpose`, `retention` | Los del formulario. Un `contact` que es un correo no se traduce |
| `requestStates.report.label`, `requestStates.report.meaning` | Los de un [estado propio](#los-estados-propios) de una solicitud |
| `letters.permit.title`, `letters.permit.text` | Los del [documento](#los-documentos-con-los-datos-puestos) `permit` |
| `look.banner.alt`, `look.logo.alt` | Lo que se ve en la imagen de cabecera y en el logotipo |
| `visit.title`, `visit.description`, `visit.moreHelp` | Los de la página o el bloque `visit` |
| `who.label`, `who.help`, `who.moreHelp`, `who.message` | Los de la pregunta `who` |
| `who.lowLabel`, `who.highLabel` | Los extremos de una valoración o una recomendación |
| `who.options.nobody.label`, `who.options.nobody.description` | Los de una opción |
| `who.rows.food.label` | El de una fila |
| `costs.rowName` | Lo que es cada fila de una tabla |
| `costs.columns.cost.label`, `costs.columns.cost.unit` | El nombre de una columna y su unidad |
| `costs.columns.kind.options.train.label` | Una opción de una columna |
| `who.answerKey.explanation`, `who.answerKey.messages.nobody` | En un cuestionario, la explicación y lo que se dice a quien elige una opción |
| `who.image.alt`, `who.video.title`, `who.video.transcript` | Los de la imagen y el vídeo de una pregunta o de un bloque |
| `who.documents.model.title` | Qué es uno de los documentos que da a descargar |

Todo esto se escribe en el editor, en [Idiomas](../guide/editor.md#traducirlo-a-otros-idiomas). También se puede traducir el fichero de la definición con otro programa y crear con él el formulario.

Un texto que no está traducido se ve en el idioma del original. Uno de un sitio que ya no existe no se ve, y no es un error.

## Un límite que depende de otra respuesta

En `number`, `date` y `time`, `min` y `max` son un valor fijo, escrito como en su respuesta, o dependen de lo que se ha respondido en otra pregunta:

```json
{
  "id": "returns",
  "type": "date",
  "label": "¿Qué día vuelves?",
  "min": { "question": "leaves", "plus": 1 },
  "max": "2027-12-31"
}
```

| Propiedad | Qué es |
|---|---|
| `question` | Una pregunta que va antes y es del mismo tipo |
| `today` | En lugar de `question`, y sólo en una fecha. Siempre `true`: se compara con el día en que se responde |
| `plus` | Cuántos días después, en una fecha, o cuántos minutos, en una hora. Con un número negativo, antes. Se puede omitir, y en un `number` no está |

Si la otra pregunta no se ve, está sin responder o no está bien, no hay límite. Una hora no pasa a otro día: 30 minutos después de las 23:45 son las 23:59.

`"min": { "today": true, "plus": 15 }` es desde 15 días después del día en que se responde, en la zona horaria de la instalación. Se comprueba al enviar. Al leer lo enviado, ese límite no está.

## Lo que se calcula

`text`, `number`, `date` y `time` pueden llevar `calculation`. Entonces nadie responde esa pregunta: sale de otras que van antes.

```json
{
  "id": "total",
  "type": "number",
  "label": "Importe del alojamiento",
  "unit": "€",
  "decimals": 2,
  "calculation": { "formula": "if({room:double}, 60.5, 40) * {nights}" }
}
```

Las fórmulas se escriben como en una hoja de cálculo, con los identificadores de las preguntas y los nombres de las funciones en inglés. El editor las enseña con sus nombres y en castellano. Caben 2000 signos.

| Se escribe | Qué es |
|---|---|
| `{nights}` | La respuesta a una pregunta que va antes. Valen todos los tipos, salvo `matrix`, `ranking` y `schedule` |
| `{room:double}` | Si se ha elegido esa opción, en `choice` y `choices` |
| `{costs:amount}` | Lo que hay en esa columna de una `table`, en todas sus filas. Sólo vale dentro de `sum`, `average`, `min`, `max`, `count` e `isBlank`, o unido a un texto |
| `60.5`, `"Del "` | Un número, y un texto. Para poner comillas dentro de un texto, dos seguidas: `""` |
| `+`, `-`, `*`, `/`, `%` | Las cuentas. También una fecha y un número de días, o una fecha menos otra |
| `=`, `<>`, `<`, `<=`, `>`, `>=` | Comparar dos cosas iguales: dos números, dos fechas, dos horas o dos textos |
| `&` | Unir textos. Una respuesta se une como se lee: una opción, con su texto |

Estas son las funciones. Lo que se les da va separado con comas:

| De qué | Funciones |
|---|---|
| Números | `sum`, `average`, `min`, `max`, `round`, `roundUp`, `roundDown`, `count` |
| Fechas y horas | `today`, `daysBetween`, `yearsBetween`, `addDays`, `addMonths`, `year`, `month`, `weekday`, `minutesBetween`, `hoursBetween`, `addMinutes` |
| Según lo que se responda | `if`, `and`, `or`, `not`, `isBlank`, `ifBlank` |
| Textos | `upper`, `lower` |

Lo que hace cada una, con su nombre en castellano, está en [la guía](../guide/calculations.md#cómo-se-escribe).

- **El resultado tiene que ser del tipo de la pregunta.** En `text` vale cualquiera, escrito como se lee. Un número se redondea a los `decimals` de la pregunta.
- **Lo que está en blanco** no cuenta al sumar, ni en `sum`, `average`, `min` y `max`. En estas dos últimas no sale nada si sólo quedan los números que están escritos en la fórmula. En lo demás no sale nada, y la pregunta queda sin responder. Tampoco sale nada al dividir por cero.
- **`required` y `requiredIf` no cuentan,** ni tampoco `points`. `min` y `max` sí: con un resultado que se pasa, no se puede enviar.
- **Lo que llegue como respuesta no vale.** Se calcula otra vez al recibirlo.
- **Con `"canChange": true`** dentro de `calculation`, el resultado es sólo una propuesta. La respuesta que llega vale y se comprueba como cualquier otra, y si no llega ninguna, vale lo calculado. Entonces `required` y `requiredIf` sí cuentan.
- **Una fórmula no es un programa.** No puede repetir nada ni leer otra cosa que esas respuestas, así que siempre termina.

## Lo que ve cada persona

Una página, un bloque o una pregunta con `showIf` sólo aparecen con lo que se ha respondido antes. Esta pregunta aparece si en la pregunta `needs` se ha elegido la opción
`camera` o la opción `light`:

```json
{
  "id": "plug",
  "type": "yes-no",
  "label": "¿Hay enchufe cerca?",
  "showIf": { "question": "needs", "answers": ["camera", "light"] }
}
```

`question` es una pregunta que va antes. De ella se dice una de estas cosas, y sólo una:

| Propiedad | Se cumple si | Con qué tipos |
|---|---|---|
| `answers` | Se ha respondido una de ellas | Los de la tabla de abajo |
| `min`, `max` o las dos | La respuesta está entre esos límites, que también valen | `number`, `date` y `time`, escritos como en su respuesta: `300`, `"2027-09-01"`, `"09:30"` |
| `answered` | Con `true`, hay una respuesta. Con `false`, no la hay | Todos |

Si tienen que cumplirse varias, van en `all`, y si basta con una, en `any`. Caben diez:

```json
"showIf": {
  "all": [
    { "question": "trip", "min": 300 },
    { "question": "how", "answers": ["plane"] }
  ]
}
```

No se puede poner un `any` dentro de un `all`. Para juntarlos, uno va en el bloque y otro en la pregunta.

Así se escriben las respuestas en `answers`:

| Tipo de `question` | Cómo se escribe cada respuesta |
|---|---|
| `choice`, `choices` | El identificador de la opción. En `choices` basta con que esté entre las marcadas |
| `yes-no` | `"yes"` o `"no"` |
| `consent` | `"yes"` |
| `rating`, `nps` | El número, entre comillas: `"0"`, `"1"`… |

Con `goTo` se va a otra página, siempre posterior. También puede ser `"#end"`, que termina el formulario: se pasa a revisar y enviar.

- **En una página,** `goTo` dice a dónde se va al acabarla: `"goTo": "food"`.
- **En una pregunta** de tipo `choice`, `yes-no`, `rating` o `nps`, dice a dónde va cada respuesta: `"goTo": { "alone": "food", "no": "#end" }`. Las que no están siguen a donde
  diga la página. Se salta al acabar la página, y no en el momento de responder. En cada página, sólo una pregunta puede tener `goTo`.

Con `requiredIf`, una pregunta aparece siempre y sólo hace falta responderla cuando se cumple. Así se pide un teléfono a quien no ha escrito su correo:

```json
"requiredIf": { "question": "email", "answered": false }
```

En `choice` y `choices`, `optionsBy` es una pregunta de antes con respuestas para elegir, y cada opción dice en `onlyWith` con cuáles se ofrece. Se escriben como en `answers`:

```json
{
  "id": "building",
  "type": "choice",
  "label": "¿En qué edificio?",
  "optionsBy": "campus",
  "options": [
    { "id": "online", "label": "Por videoconferencia" },
    { "id": "library", "label": "Biblioteca", "onlyWith": ["north", "south"] },
    { "id": "lab", "label": "Laboratorios", "onlyWith": ["north"] }
  ]
}
```

La que no lleva `onlyWith` se puede elegir siempre, también con la otra pregunta en blanco. Si con lo respondido no queda ninguna, sin contar las que llevan `above`, la pregunta no aparece. Si quedan menos que `minChoices`, basta con las que hay.

Un bloque con `notice` se ve distinto de los demás, y suele llevar `showIf`. Puede tener preguntas o sólo un texto:

```json
{
  "id": "too-late",
  "title": "El plazo es de 15 días",
  "description": "Elige otra fecha, o escribe a la secretaría.",
  "notice": "stop",
  "showIf": { "question": "day", "max": "2027-03-15" },
  "questions": []
}
```

Con `"warning"`, sólo avisa. Con `"stop"`, lo que ha respondido quien lo ve no se admite, tampoco al enviarlo por la API. No se puede publicar un formulario en el que lo vería todo el mundo.

Lo que no aparece no se comprueba, aunque tenga `required`, y no se guarda. Un bloque o una página que se queda sin ninguna de sus preguntas tampoco aparece.

## Los cuestionarios

Con `quiz` a `true`, el formulario es un cuestionario. Cada pregunta puede decir en `points` cuántos puntos vale y en `answerKey` cuál es la respuesta correcta:

```json
{
  "id": "spill",
  "type": "choice",
  "label": "Se derrama un ácido en la mesa. ¿Qué haces primero?",
  "options": [
    { "id": "warn", "label": "Avisar a quien tengas cerca" },
    { "id": "paper", "label": "Recogerlo con papel" }
  ],
  "points": 1,
  "answerKey": {
    "right": ["warn"],
    "messages": { "paper": "Algunos ácidos reaccionan con el papel." },
    "explanation": "Primero las personas y después la mesa."
  }
}
```

**`answerKey` no se envía nunca a quien responde.** Sólo la reciben quienes pueden ver el formulario en «Mis formularios», y va en el fichero que se descarga y en las plantillas.

`points` va de 0 a 1000, y se redondea a dos decimales. Una pregunta sin puntos, o con 0, no cuenta para la nota. Hace falta que alguna tenga. Si se quita `quiz`, los puntos y las respuestas correctas se guardan, pero no se usan.

Lo que puede tener `answerKey` depende del tipo, y todo se puede omitir:

| Tipo | Propiedades de `answerKey` | Cuál es la correcta |
|---|---|---|
| `choice` | `right`, `messages`, `explanation` | Los identificadores de las correctas. Si hay varias, vale cualquiera |
| `choices` | `right`, `whole`, `messages`, `explanation` | Los identificadores de todas las correctas |
| `yes-no` | `right`, `messages`, `explanation` | `["yes"]` o `["no"]` |
| `text` | `right`, `inside`, `guide`, `explanation` | Las formas de escribirla: `["ficha de seguridad", "FDS"]`. Con `multiline` no se usan, porque un texto largo lo corrige una persona |
| `number` | `right`, `margin`, `explanation` | El número. Con `margin` vale también lo que se aparte eso, hacia arriba o hacia abajo |
| `date` | `right`, `explanation` | El día, como `"2027-03-15"` |
| `matrix` | `right`, `whole`, `explanation` | Por cada fila, su opción: `{ "glass": "bin" }`. Hacen falta todas las filas |
| `ranking` | `whole`, `explanation` | El orden en el que están escritas las opciones. Quien responde las recibe en otro |
| `file` | `guide`, `explanation` | Ninguna: los ficheros los corrige una persona |

| Propiedad de `answerKey` | Qué es |
|---|---|
| `right` | Cuál es la correcta. Sin ella, la corrige una persona |
| `margin` | Lo que un número se puede apartar del correcto |
| `inside` | Con `true`, basta con que una de las formas esté dentro de lo que se escribe |
| `whole` | Con `true`, todos los puntos o ninguno. Sin ella, cada parte acertada tiene los suyos. En `choices`, cada opción que sobra quita lo que da una correcta, sin bajar de 0 |
| `messages` | Lo que se dice a quien elige cada opción, por su identificador. En `yes-no` son `yes` y `no` |
| `explanation` | Por qué es ésa la correcta |
| `format` | Cómo se ve `explanation`, como en [El formato de los textos](#el-formato-de-los-textos) |
| `guide` | Qué mirar para corregirla. Sólo lo lee quien corrige |

En una pregunta de ordenar, los identificadores sí llegan a quien responde: que no digan el orden, como `first` y `second`.

## Las solicitudes

Con `request` a `true`, el formulario es una solicitud, y cada envío está siempre en un estado:

| Estado | Qué quiere decir | A cuáles puede pasar |
|---|---|---|
| `received` | Ha llegado, y nadie ha empezado a revisarla | `reviewing`, `correcting`, `accepted`, `denied` |
| `reviewing` | Alguien la está revisando | `correcting`, `accepted`, `denied`, y a otro que sea como éste |
| `correcting` | Quien la envió tiene que corregir algo, hasta un día. Al corregirla pasa a `reviewing` | `correcting`, para cambiar lo que se pide; `reviewing`, `accepted`, `denied` |
| `accepted` | Está resuelta, y se ha aceptado | `reviewing` |
| `denied` | Está resuelta, y no se ha aceptado. Hace falta decir por qué | `reviewing` |
| `withdrawn` | Quien la envió la ha retirado, que sólo lo puede hacer esa persona y mientras no esté resuelta | `reviewing` |

El estado no está en la definición ni en las respuestas: va en cada envío, y en las descargas. Sus nombres salen en el idioma de quien los lee.

Un formulario no puede tener a la vez `quiz` y `request`. Si se quita `request`, los estados que había se guardan, pero no se ven.

### Los estados propios

En lugar de `reviewing`, `accepted` y `denied` puede haber otros, que se escriben en `requestStates`:

```json
{
  "request": true,
  "requestStates": [
    { "id": "report", "kind": "reviewing", "label": "Pendiente de informe" },
    { "id": "accepted", "kind": "accepted", "label": "Concedida", "meaning": "Se paga antes de un mes." },
    { "id": "in-part", "kind": "accepted", "label": "Concedida en parte" }
  ]
}
```

| Propiedad | Qué es |
|---|---|
| `id` | Como los de las preguntas: no cambia, y no se repite |
| `kind` | Como cuál es: `reviewing`, `accepted` o `denied`. Dice a cuáles puede pasar y si hace falta un motivo |
| `label` | Cómo se llama, con 60 letras como mucho |
| `meaning` | Qué quiere decir, para quien la envió. Se puede omitir |

- **Ocupan el lugar del de siempre.** En el ejemplo no queda `reviewing`: una recibida pasa a `report`. Como no hay ninguno que sea como `denied`, ése sigue igual.
- **Si `id` es igual que `kind`,** es el de siempre con otro nombre, y lo que ya estaba en él se llama también así. No puede ser igual que el de otro estado de siempre.
- **El orden** es el que se ve al elegir. Puede haber 30 como mucho.
- **Si se quita uno,** los envíos que están en él lo conservan, con el nombre que tenía en la última versión que lo tuvo.

## Lo que rellena la unidad

`team` es una página aparte, con sus bloques y sus preguntas. No la ve quien responde: la rellenan, en cada envío, las personas que ven las respuestas.

```json
{
  "team": {
    "id": "team",
    "title": "Para la comisión",
    "blocks": [
      {
        "id": "proposal",
        "questions": [
          { "id": "file-number", "type": "text", "label": "Número de expediente" },
          { "id": "granted", "type": "number", "label": "Importe concedido", "unit": "€", "told": true, "forStates": ["accepted"] }
        ]
      }
    ]
  }
}
```

- **Es como una página,** pero no tiene `showIf` ni `goTo`, y el título se puede dejar en blanco. Sus identificadores no pueden estar en ningún otro sitio del formulario.
- **Puede usar lo que se respondió:** en sus condiciones, sus límites, sus opciones y sus cálculos. Al revés no: nada de `pages` puede depender de `team`.
- **No puede tener** preguntas de tipo `file` ni `consent`.
- **`required`, `requiredIf` y `points` no cuentan:** se puede guardar a medias. Los límites sí.
- **Se rellena lo que dice la última versión publicada,** también en los envíos que llegaron con otra. Una pregunta que no estaba cuando se respondió cuenta como sin responder.
- **Lo que se quita de `team` se conserva** en los envíos donde ya se había rellenado, y se lee aparte.
- **Con `told`,** quien respondió lee la pregunta y su respuesta ya escrita, y nada más. Sólo hace falta traducir ésas.
- **Con `forStates`,** en una solicitud, hace falta haberla respondido para pasar a esos estados, si se ve con lo que se respondió. Si además tiene `told`, quien respondió sólo la lee mientras la solicitud está en uno de ellos. Pueden ser `reviewing`, `accepted`, `denied` o el `id` de un estado propio. En una que se calcula no hace falta nada, y sólo dice cuándo se lee. Si el formulario no es una solicitud, no cuenta.

## Los documentos con los datos puestos

En `letters` están los textos que se escriben con lo que responde cada persona, como una autorización. Puede haber 10 como mucho:

```json
{
  "letters": [
    {
      "id": "permit",
      "title": "Autorización",
      "text": "{name} puede ir a {city} desde el {day}.\n\nTeléfono: {phone}\n\n{$answers}",
      "format": { "text": [{ "from": 0, "to": 6, "bold": true }] },
      "forStates": ["accepted"]
    }
  ]
}
```

| Propiedad | Qué es |
|---|---|
| `id` | Su identificador, que no puede estar en ningún otro sitio del formulario. Va en la dirección del documento |
| `title` | Lo que se lee arriba, y lo que se pulsa para abrirlo |
| `text` | Lo que dice, con los datos entre llaves |
| `format` | Cómo se ve `text`, como en [El formato de los textos](#el-formato-de-los-textos). Lo que va entre llaves cuenta como está escrito aquí. Se puede omitir |
| `passages` | Las condiciones de lo que sólo sale con algunas respuestas, como se explica abajo. 200 como mucho. Se puede omitir |
| `onlyTeam` | Con `true`, sólo lo lee quien ve las respuestas. Se puede omitir |
| `forStates` | En una solicitud, los estados en los que lo lee quien la envió, como en [Lo que rellena la unidad](#lo-que-rellena-la-unidad). Sin ella, desde que la envía. Se puede omitir |

Un dato es el identificador de una pregunta, de `pages` o de `team`, o una de estas palabras con `$` delante:

| Dato | Qué sale |
|---|---|
| `{$number}` | El número del envío |
| `{$sent}` | El día en que se envió |
| `{$person}`, `{$email}` | El nombre y el correo de la cuenta de quien lo envió. Sin cuenta, ningún nombre, y el correo que haya escrito en la primera pregunta de tipo `email` |
| `{$state}`, `{$since}` | En qué está una solicitud, y desde qué día |
| `{$answers}` | Todo lo que se respondió |

**Cómo se escribe un dato** se dice en `format`, con una marca que lo cubre, llaves incluidas, y que tiene `as`. Puede tener además negrita y lo demás:

```json
{
  "text": "Recibirá {granted} ({granted}).",
  "format": { "text": [{ "from": 20, "to": 29, "as": "words" }] }
}
```

| `as` | De qué datos | Qué sale |
|---|---|---|
| | Todos | Una fecha, con el mes en letra. Un número, en cifras y con su unidad. De las opciones, las elegidas |
| `short` | `date`, `{$sent}` y `{$since}` | «15/03/2027» |
| `weekday` | Los mismos | «lunes, 15 de marzo de 2027» |
| `plain` | `number` con `unit` | El número, sin la unidad |
| `words` | `number` sin `unit`, con `€` o con `%` | «mil doscientos euros con cincuenta céntimos». Sólo en castellano, catalán, gallego e inglés: en otro idioma, en cifras |
| `boxes` | `yes-no`, y `choice` y `choices` con 12 opciones como mucho | Todas las opciones, con una casilla marcada en las elegidas |
| `capitals` | `text` de una línea, `choice`, `choices`, `{$person}` y `{$state}` | Lo mismo, en mayúsculas |

Si a un dato no le corresponde su `as`, sale como los demás.

**Lo que sólo sale con algunas respuestas** lleva una marca con `passage`, que es el `id` de uno de los `passages` del documento. Ahí está su `showIf`, que es como el de [lo que no siempre se ve](#lo-que-ve-cada-persona), y puede ser de cualquier pregunta de `pages` o de `team`:

```json
{
  "text": "Puede ir a {city}. Tiene que pedir el visado.",
  "format": { "text": [{ "from": 19, "to": 45, "passage": "visa" }] },
  "passages": [{ "id": "visa", "showIf": { "question": "country", "answers": ["other"] } }]
}
```

- **Si no se cumple, no sale.** Tampoco la línea en la que sólo estaba eso, ni los espacios que lo separaban de lo demás.
- **Varias marcas** pueden llevar el mismo `passage`, también en líneas distintas.
- **En una traducción** van sólo las marcas. Tienen que estar los mismos `passage` que en el original, para que nadie lea en otro idioma lo que no es para él.
- **Para quien respondió,** una pregunta de la unidad que no puede leer todavía cuenta como sin responder.

- **Una línea que tiene datos, y todos en blanco, no sale.** En una lista numerada, las siguientes cuentan una menos.
- **Una tabla y `{$answers}`** ocupan su sitio enteros si están solos en su línea.
- **Se escribe cada vez que se abre,** con el `text` de la última versión publicada y lo que se respondió, con las preguntas como estaban entonces. No se guarda.
- **Una pregunta de la unidad con `forStates`** sale en blanco, para quien envió la solicitud, mientras no esté en uno de esos estados. A quien ve las respuestas, si está sin rellenar, le sale su `label` entre corchetes.
- **Lo que está entre las llaves de una fórmula** no es un dato.
- **Un documento con `onlyTeam`** no llega nunca a quien responde, ni siquiera su título.

## Un enlace con respuestas

La dirección de un formulario puede llevar respuestas, y quien la abre se las encuentra puestas. Van detrás de `#`, con los identificadores de las preguntas:

```text
https://forms.example.org/material-audiovisual#role=teacher&items=camera&items=other&items.other=Un+tr%C3%ADpode&people=25
```

| Tipo | Cómo se escribe |
|---|---|
| `text`, `email` | Lo que se responde |
| `number`, `rating`, `nps` | El número, con un punto para los decimales: `people=2.5` |
| `date` | El día, como `day=2027-03-15` |
| `yes-no` | `off-campus=yes` u `off-campus=no` |
| `choice` | El identificador de la opción. Si la opción tiene `asksWhich`, lo que se escribe va aparte: `items.other=Un+tr%C3%ADpode` |
| `choices` | Lo mismo, una vez por cada opción: `items=camera&items=light` |
| `ranking` | Todas las opciones, en orden: `time=evening&time=morning` |
| `matrix` | Cada fila, con su opción: `opinions.sound=good&opinions.light=bad` |
| `file`, `table`, `schedule`, `consent` | No se puede |

- **Está escrito como el envío de un formulario web** (`application/x-www-form-urlencoded`). Lo hacen `URLSearchParams` en JavaScript y `urllib.parse.urlencode` en Python. En una hoja de cálculo, la función
  `URLCODIF` (en inglés, `ENCODEURL`) prepara cada respuesta.
- **Lo que no vale no es un error:** una pregunta o una opción que no existe, o un número que se pasa del máximo, no se tienen en cuenta. Lo demás sí.
- **No llega al servidor,** ni queda en sus registros, porque un navegador nunca envía lo que hay detrás de `#`. Pero cualquiera que vea el enlace lo lee.
- **Se combina con el idioma,** que va antes: `/material-audiovisual?lang=en#role=teacher`.

## Qué se comprueba

1. **Que sea un formulario.** Una propiedad mal escrita, un tipo que no existe o un identificador repetido son errores, y se dice dónde está
   cada uno: `pages[0].blocks[0].questions[1].requiered: esa propiedad no existe.` Hace falta al menos una página.
2. **Que se pueda responder.** Se comprueba aparte, porque un borrador puede estar a medias: que haya preguntas, que tengan texto y opciones, y
   que sus límites no se contradigan. En un cuestionario, que alguna pregunta tenga puntos y que la respuesta correcta se pueda dar, y que no sea también una solicitud. En una solicitud, que sus estados propios tengan nombre y no se repita. Si tiene `team`, que tenga alguna pregunta, de un tipo que pueda rellenar la unidad, y que los estados de su `forStates` existan. Si escribe documentos, que tengan título y texto, y que no nombren una pregunta ni un estado que no hay; y que las condiciones de sus frases se puedan cumplir, y sean las mismas en cada traducción. También que cada condición y cada límite dependan de algo que va antes, que cada `goTo` vaya hacia delante y que a todas las
   páginas pueda llegar alguien. Sin eso no se puede publicar.
3. **Cada respuesta**, con el mismo código en el navegador y en el servidor. Se guarda sin espacios alrededor. Lo que está en blanco no se
   guarda.

# Crear y editar un formulario

Hace falta un ordenador: en un móvil no caben la página y sus propiedades a la vez.

## Crear uno

En **Mis formularios**, pulsa **Crear formulario** y elige cómo empezar. Se abre el editor.

![La página Crear formulario: en blanco, desde un documento, con una copia de otro o con una plantilla de opinión, de inscripción, de investigación o de trámites](../images/new-form.png)

| Cómo empezar | Qué tiene |
|---|---|
| En blanco | El título que escribas y una página, sin preguntas |
| [Desde un documento](from-document.md) | Las preguntas de una encuesta o de una solicitud que ya tienes en Word o en PDF |
| Una copia de otro tuyo | Sus páginas y sus preguntas, tal como están ahora en el editor. No se copian ni las respuestas ni los [ajustes](settings.md), salvo que [no lo responda nadie](delivering.md) |
| [Con una plantilla](#con-una-plantilla) | Las preguntas que suele tener un formulario como el que necesitas |
| Importar un formulario de Kadu Forms | Lo que dice una [definición que alguien ha descargado](publishing.md#guardar-la-definición-en-un-fichero), con su título |

Si no te aparece el botón, tu cuenta no tiene permiso para crear formularios. Pídeselo a quien se ocupa de Kadu Forms en tu universidad.

El formulario nace como **borrador**: sólo lo ves tú, hasta que [lo publicas](publishing.md).

### Con una plantilla

Hay dieciséis, para lo que más se pide: opiniones, inscripciones, estudios y trámites. Pulsa una para verla y probarla como quien la responde: nada de lo que escribas ahí se envía. Si te sirve, ponle título y pulsa **Usar esta
plantilla**. Se crea un borrador tuyo, y puedes cambiar, quitar o añadir lo que quieras.

**Lo que está entre corchetes lo pones tú**: `[Tu unidad]`, `[tu correo]`, `[Primera frase]`. Si al publicar queda alguno, la página te dice cuál y dónde.

> La de **Gastos de un viaje** ya [hace las cuentas](calculations.md#calcular-en-cada-fila): suma las facturas y paga el kilómetro a 0,26 €. Si en tu universidad es otra cantidad, cámbiala en la fórmula de la columna **Importe** y en la ayuda de esa tabla.
>
> La de **Convocatoria de ayudas** trae los requisitos y los méritos, [con sus puntos](calls.md).
>
> La de **Certificado de un curso** no la responde nadie: la rellenas tú con una fila por persona, y cada una [recibe su certificado](delivering.md).
>
> La de **Cuestionario con consentimiento informado** explica el estudio y pide permiso antes de preguntar nada. Es un punto de partida: antes de usarla, comprueba con el comité de ética de tu universidad qué tiene que decir en tu caso.

Si lo que quieres es un formulario como el de otra persona de tu universidad, pídele que lo [comparta como plantilla](sharing.md#como-plantilla).

## Cómo es el editor

![El editor: las partes a la izquierda, la página en el centro y las propiedades de la pregunta elegida a la derecha](../images/editor.png)

| Dónde | Qué hay |
|---|---|
| A la izquierda | Los datos del formulario, su aspecto, si es [un cuestionario](quizzes.md), sus [documentos](letters.md), sus idiomas y sus partes: las páginas y, dentro de cada una, sus bloques |
| En el centro | La página que has elegido, como la verá quien responda |
| A la derecha | Las propiedades de lo que está elegido |

Para cambiar algo, púlsalo en el centro o a la izquierda y escribe a la derecha. El cambio se ve en la página a la vez que escribes.

- Una **página** es un paso. Si hay varias, quien responde va de una a otra con **Siguiente**.
- Un **bloque** es un grupo de preguntas con un título, dentro de una página.

## Añadir preguntas

Pulsa **Añadir pregunta** al final de un bloque, o entre dos preguntas, y elige qué quieres que te respondan:

| Tipo | Para qué | Qué se puede ajustar |
|---|---|---|
| Texto | Un nombre, una explicación | Una línea o varias, cuántos caracteres, y [cómo tiene que ser](#cómo-tiene-que-ser-un-texto) |
| Número | Una cantidad, un importe, un porcentaje | [Mínimo y máximo](#un-límite-que-depende-de-otra-respuesta), decimales y [de qué es](#una-cantidad-de-algo) |
| Fecha | Un día | [Desde cuándo y hasta cuándo](#un-límite-que-depende-de-otra-respuesta) |
| Hora | Una hora del día, de 00:00 a 23:59 | [Desde qué hora y hasta cuál](#un-límite-que-depende-de-otra-respuesta) |
| Una opción | Elegir una de una lista | Las opciones, y si se ven todas o [al desplegar](#listas-largas) |
| Varias opciones | Marcar las que hagan falta | Las opciones, cuántas se pueden marcar, y si se ven todas o [al desplegar](#listas-largas) |
| Sí o no | Una respuesta de dos | |
| Valoración | Saber si algo ha gustado o ha quedado claro | De 2 a 10 niveles, con estrellas, corazones o números, y qué significa cada extremo |
| Recomendación | Saber si alguien lo recomendaría, del 0 al 10 | Qué significa cada extremo |
| Escala por filas | Preguntar lo mismo de varias cosas | Las filas, y hasta 7 opciones iguales para todas |
| Tabla | [Las filas que hagan falta](#tablas), todas con los mismos datos: gastos, autores, asignaturas | Las columnas, qué se escribe en cada una, y cuántas filas caben |
| Horario | [Las mismas horas cada semana](#horarios), de un día a otro: un aula para un curso, una pista para entrenar | Entre qué fechas, qué días de la semana, a qué horas, y los días que no se cuentan |
| Ordenar | Saber qué se prefiere antes y qué después | Las opciones, y si cada persona las encuentra en un orden distinto |
| Correo | Una dirección de correo | [De qué dominio tiene que ser](#cómo-tiene-que-ser-un-texto) |
| Teléfono | Un número de aquí, o de otro país con su prefijo | |
| Página web | La dirección de una página | |
| DNI o NIE | Un documento de identidad | Si también vale un pasaporte |
| Código postal | Uno de España | |
| Cuenta bancaria | Un IBAN, para un pago | |
| Fichero | Pedir un documento o una foto | Cuántos, de qué tipo y cuánto puede ocupar cada uno |
| Aceptar un texto | [Unas bases, unas normas o una autorización](#aceptar-un-texto) | El texto, y lo que se lee junto a la casilla |
| Cálculo | [Un importe, unos días o una edad](calculations.md), que salen de lo que se ha respondido antes | La fórmula |

En todas puedes escribir una **Ayuda**, que se lee junto a la pregunta, y marcar **Obligatoria**. Si una sólo es para algunas personas, haz que [aparezca según lo que han
respondido antes](branching.md), o que [sólo sea obligatoria para ellas](branching.md#que-sólo-sea-obligatoria-a-veces).

Lo que sólo necesitan algunas personas va en [**Más ayuda**](#más-ayuda-para-quien-la-necesite), que sale cerrada.

Si una respuesta no se admite, porque se pasa de un límite o no es [como tiene que ser](#cómo-tiene-que-ser-un-texto), se explica por qué. Si prefieres decirlo con tus palabras, escríbelo en **Mensaje propio**.

Una valoración o una recomendación te llega como un número, así que en la hoja de cálculo se puede hacer la media. Quien responde las ve así:

![Una encuesta con una valoración de cinco estrellas, de muy mala a muy buena, y una recomendación del 0 al 10, de nada probable a muy probable](../images/rating.png)

### Cómo tiene que ser un texto

En un texto o un correo, **Qué se admite** sirve para que no llegue algo que no vale:

- **Sólo cifras,** para un número de expediente o de carné. Se puede escribir en grupos, como `100 123 456`, y se guarda sin los espacios. Para que sean nueve, pon 9 en **Mínimo** y en **Máximo**. Los ceros del principio no se pierden, que es lo que pasaría con una pregunta de número.
- **Lo que empiece por…** o **Lo que acabe en…,** para un código, como `TFG-`. Escribe uno en cada línea y basta con que cumpla uno.
- **Lo que lleve…** o **Lo que no lleve…,** para pedir que aparezca algo, o que no aparezca.

En un correo sólo se elige en qué acaba:

| Si escribes | Vale |
|---|---|
| `@example.org` | `ana@example.org` |
| `example.org` | `ana@example.org` y también `ana@alumnos.example.org` |

Esto no comprueba de quién es el correo: cualquiera puede escribir el de otra persona. Para saber quién responde, [pide que entre con su cuenta](settings.md#quién-puede-responder).

Dilo también en la **Ayuda**, para que se lea antes de escribir. En papel sale solo.

### Una cantidad de algo

Si un número es de euros, de horas o un porcentaje, escríbelo en **Unidad**: `€`, `%`, `kg`, `horas a la semana`. Quien responde lo lee al lado del hueco, y no tiene que ponerlo.

- **La respuesta sigue siendo un número.** En la hoja de cálculo la unidad va en el título de la columna, y las cantidades se pueden sumar.
- **Di cuántos decimales admite.** Al crearla, ninguno: para un importe con céntimos, pon 2.
- **Un porcentaje** es un número de 0 a 100. Ponlo en **Mínimo** y **Máximo**.

![Cuánto cuesta el viaje, con el símbolo del euro detrás del hueco, y al lado la cuenta en la que se ingresa la ayuda](../images/amounts.png)

### Un límite que depende de otra respuesta

El día de vuelta no puede ser antes que el de ida, y no puede haber más menores que personas. Para que se compruebe al responder:

1. Escribe las dos preguntas, primero la que sirve de límite. Tienen que ser del mismo tipo: dos fechas, dos horas o dos números.
2. Elige la segunda y pulsa **No antes que otra fecha** o **No después que otra fecha**. En un número, **No menor que otro número** o **No mayor que otro número**.
3. En **Se compara con**, elige la pregunta. Empieza con la más cercana.
4. En una fecha o una hora, di el **Margen**: si vale el mismo día, o cuántos días después o antes.

![Las propiedades de «¿Qué día vuelves?»: no puede ser antes que «¿Qué día sales?», con un margen de un día después, y un ejemplo con dos fechas](../images/compare.png)

Debajo hay un ejemplo, para ver si es lo que quieres. Con el margen se dicen otras cosas: que una reunión dure dos horas como mucho, o que los papeles lleguen 15 días antes del viaje.

- **Se dice cuál es el límite de cada persona.** Si ha puesto que sale el 10 de marzo, lee «La primera fecha posible es el 11/03/2027». Con **Mensaje propio** puedes explicar por qué.
- **Si la otra está en blanco, no hay límite.** Si hace falta siempre, márcala **Obligatoria**.
- **Un límite es fijo o depende de otra respuesta,** pero no las dos cosas. El otro puede ser distinto: no antes que la ida, y hasta el 31 de diciembre.

### A partir de hoy, o hasta hoy

Una fecha se puede comparar también con el día en que alguien responde. En **Se compara con**, elige **El día en que se responde**:

| Qué quieres | Qué se pone |
|---|---|
| Una reserva, que no sea para un día que ya ha pasado | No antes que otra fecha: el mismo día vale |
| Pedir algo con 15 días de antelación | No antes que otra fecha: 15 días después |
| Algo que ya ha ocurrido, como una avería | No después que otra fecha: el mismo día vale |
| Un gasto de los últimos 30 días | No antes que otra fecha: 30 días antes |

- **Es el día de la universidad,** aunque quien responda esté en otro país.
- **Si luego cambia lo que envió,** cuenta el día en que lo envió por primera vez. Si no, no podría corregir su teléfono dos semanas después.
- **Para tener una edad un día concreto,** pon una fecha fija en **Hasta**: la edad en años no se cuenta bien en días.

### Escala por filas

Cada fila es una frase, y todas se responden con las mismas opciones. Al crearla ya están puestas las cinco más habituales, de «Muy en desacuerdo» a «Muy de acuerdo»: cámbialas si
preguntas por otra cosa, como la frecuencia.

![Una escala con cuatro filas, que se responden de muy en desacuerdo a muy de acuerdo, y debajo una lista de cuatro cosas para poner en orden](../images/matrix.png)

- Si la marcas **Obligatoria**, hay que responder todas las filas, y a quien se deja una se le dice cuál. Si no, se puede dejar cualquiera en blanco.
- En un móvil no caben las opciones en columnas, y salen debajo de cada frase. Con muchas filas la página se hace larga: mejor dos escalas de cinco que una de diez.
- En la tabla de respuestas y en las descargas, cada fila es una columna.

### Ordenar

Quien responde arrastra cada opción a su sitio, o la mueve con las flechas. Si ya le parece bien como está, pulsa **Me vale este orden**; hasta entonces cuenta como sin responder. Así
no se confunde a quien ha elegido ese orden con quien no ha tocado nada.

Mucha gente deja arriba lo que ya estaba arriba. Para que no pese, marca **Opciones en orden aleatorio**.

### Fichero

Al crearla admite un solo fichero, PDF o imagen, de 10 MB como máximo. Quien responde lee esos límites antes de elegirlo, así que no hace falta que los escribas en la ayuda.

- **Cuántos, como máximo:** hasta 10. Si necesitas documentos distintos, mejor una pregunta para cada uno: así ves de un vistazo cuál falta, y puedes marcar como obligatorios sólo
  los que lo sean.
- **De qué tipo:** marca sólo los que vayas a poder abrir. Con **Cualquiera** te puede llegar un formato que no conoces. Los programas no se admiten nunca.
- **Tamaño máximo de cada uno:** una foto de móvil ocupa de 2 a 8 MB, y un documento escaneado, unos 0,5 MB por página. Un vídeo de un minuto pasa de 50 MB: es mejor pedir su
  dirección en una pregunta de texto.

Si al publicar pone que **aquí no se pueden adjuntar ficheros**, a tu universidad le falta el antivirus que los mira. Lo arregla [quien administra Kadu Forms](../install.md#los-ficheros-que-se-adjuntan).

### Aceptar un texto

Para unas bases, unas normas o una autorización. En **Texto que se acepta** va el texto entero, y en **Junto a la casilla**, lo que se dice al marcarla, como «He leído las bases y las acepto».

![Las bases de una convocatoria, plegadas, con un botón para leer el texto entero y debajo la casilla para aceptarlas](../images/consent.png)

- **Al crearla ya es obligatoria:** sin marcarla no se puede enviar. Si se puede decir que no, como en «Podéis publicar fotos en las que salgo», quita **Obligatoria**.
- **Una casilla para cada cosa.** Con «Acepto las bases y que publiquéis mis fotos», quien no quiere lo segundo no puede aceptar lo primero.
- **Pon aquí el texto, mejor que un enlace.** Si es largo sale plegado, y se abre con **Leer el texto entero**. Si está en otra página y alguien la cambia, no sabrás qué aceptó cada persona.
- **La marca quien responde.** Empieza siempre vacía, también en [un enlace con respuestas ya puestas](sharing.md#un-enlace-con-respuestas-ya-puestas).
- **Si publicas otra versión,** a quien lo tenía a medias se le vuelve a pedir cuando lo abre otra vez. Cada respuesta se lee siempre con el texto que aceptó quien la envió.

Para usar los datos que te dan en una solicitud no suele hacer falta pedir permiso, sino decir [para qué son](#si-pide-datos-de-una-persona). Si tienes dudas, pregunta a quien se ocupa de la protección de datos en tu universidad.

### Los datos de una persona

El correo, el teléfono, la página web, el DNI o NIE, el código postal y la cuenta bancaria se comprueban solos. Úsalos en lugar de un texto: quien se equivoca lo sabe en el momento, y no
tienes que escribirle después.

- **Cada cual lo escribe a su manera,** con espacios, puntos, guiones o en minúsculas. A ti te llegan todos igual: `12345678Z`, `600123456`, `ES9121000418450200051332`.
- **Del DNI, del NIE y del IBAN se comprueba que el número sea posible:** si alguien cambia una cifra, no cuadra. Eso no quiere decir que sea suyo. Si hace falta saberlo, [pide que entre con su
  cuenta](settings.md) o el documento.
- **El pasaporte no se puede comprobar,** porque cada país los numera a su manera. Marca **También un pasaporte** si te puede responder alguien que no tenga DNI ni NIE.
- **Para el NIF de una empresa o de una asociación,** usa una pregunta de texto.
- **No se proyectan ni se publican nunca,** porque dicen quién es alguien. Pide sólo los que vayas a usar, y di [para qué son](#si-pide-datos-de-una-persona).

### Las opciones

- **Para añadir varias de una vez,** copia la lista de otro programa y pégala en una opción. Se crea una por cada línea.
- **Para pasar a la siguiente** mientras escribes, pulsa **Intro**. Si no hay más, la añade.
- **Añadir «Otro»** pone al final una opción con un hueco para escribir cuál.
- **Añadir «Ninguna de las anteriores»** o **«Todas las anteriores»** pone al final una opción que no se puede marcar junto con otra: al marcarla se quitan las demás. El texto se
  puede cambiar por otro, como «No asistiré».
- **Opciones en orden aleatorio** las saca en un orden distinto para cada persona, para que no se marquen más las primeras. «Otro», «Ninguna…» y «Todas…» se quedan
  donde están. No lo marques si tienen un orden propio, como los meses o de menos a más.
- **Limitar las plazas** dice [cuánta gente puede elegir cada una](#plazas-limitadas), como los turnos de un taller.
- **Esperar una respuesta de cada opción** te dice [cuáles faltan por llegar](missing.md), como el delegado de cada grupo.
- **No siempre las mismas** ofrece unas u otras [según lo que se haya respondido antes](branching.md#opciones-según-otra-respuesta): sólo los edificios del campus elegido.

### Listas largas

Con asignaturas, países o edificios, nadie encuentra lo suyo en una lista de ochenta casillas. En **Se ven**, elige **Al desplegar**. Quien responde escribe una parte del nombre y elige entre lo que sale. Si se pueden elegir varias, las elegidas quedan debajo, siempre a la vista:

![Una pregunta, «¿Qué asignaturas podrías dar?», en la que alguien ha escrito «progra» y le salen dos asignaturas](../images/long-list.png)

- **No hace falta escribirlo bien del todo.** Dan igual las mayúsculas, las tildes y el orden de las palabras, y también se busca en la descripción de cada opción. Ahí puedes poner el código o la titulación.
- **«Otra» sale siempre al final,** también cuando no se encuentra nada.
- **Pega la lista entera,** por ejemplo una columna de una hoja de cálculo: cada línea es una opción.
- Con doce opciones o menos, y si sólo se elige una, sale la lista desplegable del navegador, sin buscador.

### Plazas limitadas

Para los turnos de un taller, las visitas de una jornada o el autobús de una excursión. En una pregunta de una opción o de varias, marca **Limitar las plazas**.

![Los turnos de un taller en el editor, con las plazas de cada uno en las propiedades de la pregunta](../images/places.png)

1. En **En cada opción**, escribe cuántas hay. Se pone en todas.
2. Si una tiene otras, cámbiala debajo. En blanco no tiene límite: así puedes añadir una como «En ninguno: avisadme si hay otro», que hace de lista de espera.

Quien responde ve cuántas quedan de cada una, y lo que está completo ya no se puede elegir:

![La pregunta del turno, con un turno completo, otro en el que queda una plaza y otro en el que quedan siete](../images/places-left.png)

- **La plaza se ocupa al enviar,** no al elegirla. Si alguien se queda con la última mientras otra persona está respondiendo, a esa le decimos que elija otra, y no pierde nada de lo que ha escrito.
- **Si una pregunta obligatoria se queda sin ninguna,** el formulario dice que ya no quedan plazas. No hace falta que lo cierres.
- **Una plaza vuelve a estar libre** si eliminas la respuesta, si esa persona [cambia lo que envió](settings.md#cambiar-lo-enviado) o, en una [solicitud](requests.md), si la retira o se la deniegas.
- **Para añadir o quitar plazas,** cambia el número y publica otra vez. Nadie pierde la que ya tenía, aunque ahora haya menos.
- **Tú puedes pasarte.** Lo que corrige o rellena la unidad no tiene límite: si alguien llama y cabe, añádelo.
- **Cuántas quedan** lo tienes también en el [resumen](summary.md) de las respuestas.

> Si además hay un [tiempo máximo](settings.md#un-tiempo-máximo-para-responder) y se acaba, se envía lo que haya, sin lo que se ha quedado sin plazas. Para una inscripción no lo pongas.

## Tablas

Para pedir lo mismo varias veces, sin saber cuántas: los gastos de un viaje, las personas de un equipo, los libros de una donación. Quien responde tiene una fila y añade las que necesite:

![Una pregunta, «¿En qué se ha gastado?», con una tabla de tres gastos: el concepto, la fecha, el importe y el tipo de cada uno, y debajo el botón Añadir gasto](../images/table.png)

- **Cada columna tiene su nombre y su tipo:** un texto, un número, una fecha, una hora, una opción de una lista, un correo, un teléfono, una página web, un DNI, un código postal o una cuenta bancaria. Se comprueba igual que una pregunta de ese tipo, y lo que está mal se dice en su casilla.
- **Una columna obligatoria** lo es en las filas que se usan. Una fila en blanco es como si no estuviera.
- **En «Cada fila es»** escribe en singular lo que es: `gasto`, `autor`, `libro`. El botón dirá «Añadir gasto».
- **Filas, como mínimo,** es para quien empiece a rellenarla: salen ya puestas. Si la tabla no es obligatoria, se puede dejar entera en blanco. Para que no se pueda, marca **Obligatoria**.
- **Pon las columnas justas.** Caben diez, pero con más de cinco o seis ya no se ve como una tabla en muchas pantallas. En un móvil, cada fila es una ficha con sus datos uno debajo de otro.
- **Si lo que quieres es una opinión sobre varias cosas** que tú ya sabes, usa **Escala por filas**.

En la hoja de cálculo, cada tabla tiene [su propia hoja](submissions.md#las-filas-de-una-tabla), con una línea por cada fila. Una tabla no tiene puntos en un [cuestionario](quizzes.md) ni se [publica](publishing-results.md).

**Para que salga el total,** añade debajo un [cálculo](calculations.md#sumar-las-filas-de-una-tabla): `SUMA([Gastos: Importe])`. **Y para que una columna salga sola,** como kilómetros por precio, marca en ella [**Se calcula**](calculations.md#calcular-en-cada-fila).

## Horarios

Para pedir algo todas las semanas a la misma hora, como un aula para un curso. Quien responde pone el primer día, el último y las franjas de cada semana, y **las fechas salen solas**:

![Una pregunta, «Días y horas», con las dos fechas y dos franjas, los lunes y los viernes. Al lado, cuántas sesiones y horas salen, los días que no se cuentan y el botón Ver las fechas](../images/schedule.png)

- **Desde y Hasta** son las fechas entre las que tiene que estar, por ejemplo las del curso. También pueden [depender de otra respuesta o del día en que se responde](#un-límite-que-depende-de-otra-respuesta).
- **Qué días se pueden elegir:** empieza de lunes a viernes.
- **Empieza, como pronto,** y **Termina, como tarde,** son las horas entre las que tiene que estar, como las que abre el edificio.
- **Días que no se cuentan** son los festivos y las vacaciones. Pulsa **Añadir días** y pon el motivo y la fecha o, si son varios, también la última. Quien responde ve cuáles le tocan y por qué, y esas fechas no salen. Kadu Forms no sabe qué días son fiesta en tu universidad: ponlos tú.

De un día a otro puede haber un año como mucho, y caben 30 franjas por semana. No deja poner dos que coincidan, ni enviarlo si no sale ninguna fecha.

**No sabe si el aula está libre.** Cada persona puede pedir el día y la hora que quiera, y quien lo revisa ve si coincide con otra. En la hoja de cálculo hay [una línea por cada fecha](submissions.md#las-fechas-de-un-horario), así que se ordenan por día y se ve enseguida.

**Si unas personas piden un día y otras todas las semanas,** pregúntalo antes y que salga [una cosa o la otra](branching.md). Así está hecha la plantilla **Reserva de un espacio**.

Un horario no tiene puntos en un cuestionario, no se usa en un cálculo ni en una condición, y no se [publica](publishing-results.md).

## Preguntas para la unidad

Hay cosas que no responde quien rellena el formulario, sino quien lo recibe: el número de expediente, si falta algún documento, cuánto se concede. Para apuntarlas en cada respuesta, pulsa **Añadir preguntas para la unidad**, a la izquierda, debajo de las páginas.

![El editor con el apartado de la unidad abierto: avisa de que quien responde no ve nada de eso, y una de las preguntas dice que la lee quien respondió](../images/unit-questions.png)

Se escriben como las demás, en bloques, y en cualquier formulario. Sólo cambia esto:

- **Quien responde no las ve,** ni sabe que están. Tampoco salen en la vista previa, en papel ni en el resumen.
- **Se rellenan poco a poco,** [al abrir cada respuesta](submissions.md#lo-que-rellena-tu-unidad): se pueden guardar a medias.
- **Marca Quien respondió la puede leer** en las que sean para esa persona, como el importe concedido. Lee la pregunta y lo que pongáis, en cuanto lo guardéis.
- **En una solicitud, elige para qué estados hace falta.** Si en «Importe concedido» marcas «Aceptada», nadie puede aceptar una sin poner cuánto. Y si quien la envió lo puede leer, lo lee sólo cuando está aceptada, y no mientras es una propuesta.
- **Pueden depender de lo que se respondió:** aparecer sólo con unas respuestas, o calcularse con ellas. Por ejemplo, la ayuda por semana multiplicada por las semanas que pidió.
- **No se pueden pedir ficheros ni que se acepte un texto.**

Si compartes el formulario [como plantilla](sharing.md#como-plantilla), o lo duplicas, el apartado va también. Para quitarlo, elígelo a la izquierda y pulsa **Eliminar**: lo que ya hayáis rellenado no se pierde.

## Más ayuda, para quien la necesite

La **Ayuda** de una pregunta la lee todo el mundo, así que tiene que ser corta. Los casos dudosos, las preguntas que siempre os hacen o las normas que se aplican van en **Más ayuda**, debajo. Quien responde ve sólo esas
dos palabras, y al pulsarlas lo lee ahí mismo, sin salir del formulario:

![Una pregunta que pide la carta de aceptación. Debajo de la ayuda está abierto «Más ayuda», con tres dudas y sus respuestas: qué tiene que decir, si vale un correo y qué hacer si todavía no se tiene](../images/more-help.png)

También la tienen los bloques y las páginas, para lo que no es de una sola pregunta.

- **Escríbela como te lo preguntan:** la duda en negrita y debajo la respuesta. Es más fácil de encontrar que un párrafo largo.
- **Lo que hace falta para responder bien va en la Ayuda.** Muchas personas no abrirán la otra.
- **Si aun así os preguntan,** se puede hacer [desde el propio formulario](doubts.md), y os llega diciendo de qué pregunta es.
- **Para saber si sirve,** si se pueden preguntar dudas, quien la lee [dice si se la ha resuelto](doubts.md#saber-si-la-ayuda-sirve).
- **Si es una norma que ya está publicada,** pon el enlace y di en una frase qué dice.
- **En papel** sale entera, debajo de la pregunta. Al [escuchar la página](answering.md#leerlo-mejor) se lee sólo si está abierta.

## Dar formato al texto

Las descripciones, las preguntas, su ayuda y las opciones pueden llevar negrita, colores o enlaces. Al escribir en una de ellas salen los botones encima:

![El editor con la descripción de un formulario: tiene una lista, una parte en negrita y un enlace, y encima del campo están los botones para dar formato](../images/format.png)

| Botón | Qué hace |
|---|---|
| **N**, *C* y S | Negrita, cursiva y subrayado |
| La letra con una línea debajo | El color y el tamaño |
| La lista | Con puntos o con números. En una pregunta y en una opción, que son una sola línea, no está |
| La cadena | Un enlace a una web o a un correo. En una opción no está, porque se pulsa para elegirla |
| La raíz con una x | Una [fórmula](#escribir-fórmulas) |

- **En una opción,** los botones salen al pulsar el que hay al final de su campo.
- **Para quitarlo todo de una vez,** selecciona el texto y elige **Quitar el formato**, donde los colores.
- **Si pegas de otro programa,** se queda lo que hay en la tabla, y lo demás se va: los tipos de letra, las tablas, las imágenes…
- **Una dirección completa, como `https://example.org`, se puede pulsar** aunque no le pongas el enlace. Los enlaces a una web se abren en otra pestaña, para que nadie pierda lo que llevaba respondido.

El formato es para quien responde. En la tabla de respuestas, en las descargas, en los correos y al escucharlo en voz alta sólo está el texto, así que **no digas nada sólo con un color**: «las que están en rojo
son obligatorias» no lo entiende quien no lo ve.

## Escribir fórmulas

Pulsa el botón de la raíz con una x, el último de los que salen al escribir. Se abre un cuadro que enseña cómo queda la fórmula mientras la haces:

![El cuadro de una fórmula: arriba, cómo queda la de las ecuaciones de segundo grado; debajo, dónde se escribe, los botones con los símbolos, cómo se lee en voz alta y dónde va](../images/formula.png)

- **Con los botones.** Cada uno pone un símbolo o una parte con huecos, que se ven como □. Escribe en el que está marcado y pulsa la tecla del tabulador para ir al siguiente. Si antes de pulsar un botón seleccionas algo,
  va dentro: con «a + b» seleccionado, el de la fracción lo pone arriba.
- **Escribiéndola,** si conoces LaTeX: `\frac{1}{2}`, `x^2`, `\sqrt{3}`… Al pasar por un botón con el ratón se ve lo que escribe. En castellano están `\sen`, `\tg`, `\arcsen`, `\arctg`, `\mcd` y `\mcm`.
- **Dónde va.** En la frase, como «si *x* = 2, ¿cuánto vale…?», o en su propia línea, que es mejor para las que tienen fracciones o sumas con límites. En una opción va siempre en la frase.

**Mira cómo se lee en voz alta.** Se propone solo, y es lo que oye quien no ve la fórmula. También es lo que sale donde no se puede dibujar: la tabla de respuestas, las descargas y los correos. Cámbialo si en clase se dice de otra manera.

Dentro del texto, la fórmula es una sola pieza: púlsala para cambiarla, o llega hasta ella con las flechas y pulsa **Intro**. Con **Supr** se borra entera.

Hay un formulario de ejemplo con varias, «Prueba de nivel de Matemáticas». Es una encuesta: todavía no se puede decir cuál es la respuesta buena.

## Poner imágenes

Una imagen puede ir en un bloque, en una pregunta o en cada opción:

![Una encuesta con el plano de un edificio en el bloque, cuatro dibujos para elegir cómo se ponen las mesas y una señal en una pregunta](../images/images.png)

- **En un bloque o en una pregunta,** elígelo y pulsa **Añadir imagen**. Puede ser **Pequeña** o ir **A lo ancho**, que es mejor para un plano o un gráfico.
- **En una opción,** pulsa el botón con el dibujo de una imagen que hay junto a su descripción. Con que una la tenga, todas se ven como en la captura, una junto a otra. Si lo que
  has elegido es que la lista salga al desplegar, no hay dónde verlas.

Sirven las imágenes JPG, PNG y WebP. Las grandes se reducen al subirlas, y a las fotos se les quitan los datos que no se ven, como el lugar donde se hicieron.

**Escribe qué se ve en ella.** Hay quien rellena el formulario sin verla, con un programa que se lo lee en voz alta:

- Di lo que hace falta para responder, y no cómo es la imagen: «Plano de la planta baja, con la entrada a la izquierda» sirve más que «Plano azul y blanco».
- Si no aporta nada, marca **Es sólo un adorno**, y no se lee. Hay que hacer una cosa o la otra para poder publicar.
- En una opción puedes dejarlo vacío si con su nombre basta.

> [!IMPORTANT]
> Quien tenga la dirección de una imagen puede verla, también antes de publicar el formulario. No pongas ninguna que sea confidencial.

## Poner un vídeo

El vídeo tiene que estar ya en otra web: Kadu Forms no los guarda. Elige el bloque o la pregunta, pulsa **Añadir vídeo** y pega su dirección:

![El editor con un bloque elegido: a la derecha, la dirección del vídeo, de qué trata y lo que se dice en él, y en el centro, cómo se verá](../images/video.png)

| Dónde está | Qué dirección copias | Cómo se ve |
|---|---|---|
| YouTube o Vimeo | La de su página, o la que da el botón **Compartir** | En el formulario |
| La web de vídeos de tu universidad | La de su página | En otra pestaña |
| En cualquier web, como un fichero | La que acaba en `.mp4` o `.webm` | En el formulario |

- **De qué trata** se lee junto al vídeo, y hay que escribirlo para poder publicar.
- **Lo que se dice** es para quien no puede oírlo, o no quiere en ese momento. Se despliega debajo. Si es información que hace falta para responder, escríbelo siempre.
- Compruébalo en **Vista previa**. Si el vídeo es privado, o quien lo subió no deja verlo en otras webs, quien responde tampoco podrá.

Quien abre el formulario no se conecta con la otra web hasta que pulsa el vídeo, y antes lee cuál es. Desde ese momento, esa web puede saber desde qué ordenador se ve, y que se
hace desde la web de los formularios, pero no desde cuál de ellos.

## Dar documentos para descargar

Si pides un papel que tiene que tener una forma, como una carta o un presupuesto, da también el modelo. Y si hay que leer algo antes de responder, ponlo ahí mismo. Elige la pregunta o el bloque y pulsa
**Añadir documento**:

![El editor con una pregunta de fichero elegida: a la derecha, el modelo que se da a descargar y qué es, y en el centro, cómo se verá](../images/documents.png)

- **Qué es** es lo que se pulsa para descargarlo. Sale escrito a partir del nombre del fichero: cámbialo si no se entiende.
- **Caben cinco en cada sitio,** de hasta 10 MB cada uno. Sirve cualquier fichero que no sea un programa.
- **Si sale otro modelo,** pulsa **Cambiar** y elígelo. Lo que has escrito en **Qué es** se queda, y quien abra el formulario verá el nuevo cuando lo publiques.
- **Si el formulario está en varios idiomas,** se traduce lo que has escrito en **Qué es**, pero el documento es el mismo para todo el mundo. Si tienes uno para cada idioma, añade los dos y dilo ahí.

Para que te lo devuelvan relleno, la pregunta tiene que ser de tipo [Fichero](#fichero). Un PDF con campos o un `.docx` se rellenan en el ordenador; uno escaneado, sólo a mano.

> [!IMPORTANT]
> Quien tenga la dirección de un documento puede descargarlo, también antes de publicar el formulario. No pongas ninguno con datos de nadie, ni con tu nombre en las propiedades del fichero si no quieres que se vea.

Si el botón no está, tu instalación no admite ficheros: [hace falta el antivirus](../install.md#los-ficheros-que-se-adjuntan).

## Que escriba un documento

Un certificado o una autorización con los datos de cada persona se escribe una vez, en **Documentos**, a la izquierda. Está explicado en [Documentos con lo que responden](letters.md).

## Mover, duplicar y eliminar

Lo que está elegido lleva una barra con cuatro botones: **Subir**, **Bajar**, **Duplicar** y **Eliminar**. Para llevar una pregunta a otro
bloque, o un bloque a otra página, elige el sitio en **Está en**.

Si te equivocas, pulsa **Deshacer**, arriba a la derecha.

## Preguntas en orden aleatorio

Para que quien está al lado no responda lo mismo a la vez, o para que en una encuesta larga no se contesten siempre con prisa las mismas. Elige el bloque y marca
**Preguntas en orden aleatorio**.

- Cada persona ve las preguntas de ese bloque en un orden distinto, que no cambia mientras responde. Ninguna sale de su bloque.
- **Si una pregunta tiene que ir la primera,** o habla de «la anterior», elígela y marca **Siempre en su sitio**.
- En el editor las sigues viendo como las has escrito. En la vista previa cambian de orden cada vez que la abres.
- Las respuestas te llegan en el orden del formulario, y no se guarda en cuál las ha visto cada persona.

El nombre y el correo, mejor en otro bloque: así se preguntan siempre en el mismo sitio.

## Los datos del formulario

Es lo primero de la izquierda.

| Dato | Dónde se lee |
|---|---|
| Título | En todas partes |
| Dirección | Es lo que va al final del enlace. Se propone a partir del título, y la puedes cambiar |
| Resumen | En la lista de formularios de la página de inicio |
| Descripción | Al empezar a rellenarlo |
| Responsable, a quién va dirigido y contacto | También al empezar. Si el contacto es un correo, se puede pulsar para escribir |
| Para qué son los datos y cuánto tiempo se guardan | También al empezar, y en [la hoja en blanco](printing.md) |

Al final hay dos casillas para cambiar cómo se ve:

- **Preguntas numeradas** pone 1, 2, 3… delante de cada pregunta, seguidos de una página a otra. No los escribas en el texto: al mover una pregunta cambian solos.
- **Ocultar los pasos** quita la lista de páginas. Quien responde sólo ve cuántas preguntas hay en total, y sigue yendo de una página a otra con los mismos botones.

Los números son para quien responde: en la tabla de respuestas y en las descargas no salen. Si además las preguntas van en orden aleatorio, la 3 de una persona no es
la 3 de otra, así que no digas «mira la 3».

Una dirección que ya usa otro formulario no se puede elegir. Si cambias la de uno que ya recibe respuestas, **la de antes sigue llevando a
él**, así que los carteles y los correos que ya la tengan siguen valiendo.

### Si pide datos de una persona

Un nombre, un correo, un teléfono o un fichero son datos personales, y quien los da tiene derecho a saber antes para qué son. Dilo en dos frases cortas, sin citar leyes:

| Dato | Por ejemplo | Mejor que |
|---|---|---|
| **Para qué son los datos** | «Organizar el taller y avisarte si cambia algo.» | «Gestión de la actividad.» |
| **Cuánto tiempo se guardan** | «Hasta que acabe el curso.» | «El tiempo necesario.» |

- **Pide sólo lo que vayas a usar.** Si para apuntarse a un taller no hace falta el DNI, quita la pregunta.
- **Di en Responsable qué unidad es,** con su nombre completo: es quien responde de esos datos.
- **Cuando llegue la fecha, elimínalos tú.** Kadu Forms no los elimina solo. Puedes [quitar las respuestas](submissions.md#eliminarlas) o el formulario entero.
- **Lo que vale para toda la universidad no hace falta escribirlo.** Si quien la instaló ha dicho cuál es la página de protección de datos, al lado sale **Tus derechos sobre ellos**, que lleva a ella.

Si el formulario pide algo de esto y no lo dices, la página de publicar te lo recuerda.

> [!TIP]
> Quien se ocupa de la protección de datos en tu universidad te puede decir cuánto tiempo se guarda cada cosa. Pregúntale también si vas a pedir datos de salud, de menores o de cientos de personas.

## Darle un aspecto propio

Si no haces nada, el formulario se ve con el color y el logotipo de tu universidad. Para unas jornadas, un concurso o una encuesta que quieras que se distinga, pulsa **Aspecto**, a la
izquierda. En el centro sale el formulario de verdad, que cambia mientras eliges, en **Ordenador** o en **Móvil**:

![El editor en «Aspecto»: en el centro, un formulario con una imagen de cabecera y su logotipo, y a la derecha, los temas y las portadas para elegir](../images/look.png)

**El tema** son sus colores. Hay ocho hechos, y con **Color propio** pones el tuyo, por ejemplo el de tu facultad, y eliges si el fondo es gris, suave u oscuro. Vale cualquier color: si es
tan claro que no se leería, te lo dice, y en los textos usa uno más oscuro.

**La portada** es dónde se lee de qué va el formulario:

| Portada | Cuándo va bien |
|---|---|
| En columna | Casi siempre. En un ordenador, lo que has explicado sigue a la vista mientras se responde |
| Arriba | Con una imagen apaisada, o si las preguntas necesitan todo el ancho |
| Página aparte | Cuando hay que leer algo antes. Las preguntas salen al pulsar **Empezar** |
| Sólo el título | Con dos o tres preguntas, para que se vean enseguida. Lo demás se lee al pulsar **De qué va** |

**Las imágenes** pueden ser tres, y ninguna hace falta:

- **Imagen de cabecera.** Va con el título, recortada para que quepa. En **Lo que no puede faltar**, pulsa la parte que tiene que verse siempre, y debajo comprueba cómo queda en un ordenador y
  en un móvil. Escribe qué se ve en ella o marca **Es sólo un adorno**, como en [las demás](#poner-imágenes).
- **Logotipo del formulario.** El de unas jornadas o el de un departamento, junto al título. El de la universidad no se quita: está siempre arriba, para que quien responde sepa dónde está.
- **Imagen de fondo.** Se ve alrededor de las preguntas en las pantallas anchas, y nunca debajo de un texto. En un móvil ni se ve ni se descarga.

No pongas en una imagen nada que haya que leer, como una fecha o un plazo: en un móvil puede quedar cortado, y quien no la ve no se entera. Escríbelo en la descripción.

El aspecto se publica como lo demás: lo que cambies no se ve hasta que vuelves a [publicar](publishing.md). Para quitarlo todo, pulsa **Volver al aspecto de la universidad**.

> [!NOTE]
> Quien responde puede cambiar el fondo y el tamaño de la letra con las [ayudas de lectura](answering.md#leerlo-mejor). Si lo hace, se ve como esa persona ha elegido, y no con tu tema.

## Traducirlo a otros idiomas

Con un solo formulario puede responder gente que habla idiomas distintos. Cada persona [lo lee en el suyo](answering.md#leerlo-en-otro-idioma), y todas las respuestas llegan a la misma tabla.

1. Pulsa **Idiomas**, a la izquierda, y **Añadir idioma**.
2. Escribe cada texto a la derecha de su original. Las traducciones las pones tú: Kadu Forms no traduce nada ni envía los textos a ningún sitio.
3. Marca **Ofrecerlo a quien responde**. Compruébalo en **Vista previa**, donde se puede cambiar de idioma, y vuelve a [publicar](publishing.md).

![El editor en «Idiomas»: cada texto del formulario en castellano y, a su derecha, su traducción al inglés. El resumen está sin traducir, y en la descripción pone que el original cambió](../images/translate.png)

**Los textos que se repiten,** como «De acuerdo» en diez preguntas, se traducen una vez: al salir del campo se ponen en los demás. Si en uno tiene que decir otra cosa, pulsa **Sólo aquí**.

**Si cambias el original después,** su traducción sigue ahí, y pone **El original cambió**, con lo que es nuevo y lo que ya no está. Corrígela o, si te vale como está, pulsa **Sigue valiendo**.

**Lo que falta por hacer** se ve pulsando **Sin traducir** o **Antiguos**, arriba. A la izquierda, junto a cada idioma, pone cuántos textos quedan. No hace falta terminarlo para publicar: lo que no esté
traducido se ve en el idioma original.

| Idioma | Los botones y los mensajes, como «Siguiente» o «Falta la respuesta» |
|---|---|
| Castellano, catalán, euskera, gallego e inglés | También salen en ese idioma |
| Valenciano | Salen en catalán |
| Cualquier otro | Salen en el idioma original del formulario |

**El idioma original** es en el que escribes el formulario. Si no es el castellano, elígelo en **Idiomas**, a la derecha: los botones y los mensajes salen en él.

**Los mensajes que escribes en Ajustes,** como el de después de enviar, se traducen [allí mismo](settings.md#los-mensajes-en-otros-idiomas). Si falta alguno, lo pone a la derecha, en cada idioma.

## Se guarda solo

No hay ningún botón para guardar. Arriba a la derecha pone **Guardado** cuando todo está a salvo. Puedes cerrar la página y seguir otro día.

| Si pone | Qué hacer |
|---|---|
| **Sin conexión** | Nada: [puedes seguir](#sin-conexión) |
| **No se ha podido guardar** | Pulsa **Reintentar**. No cierres la página: lo último que has cambiado sólo está ahí |
| **Tu sesión ha terminado** | Entra en otra pestaña, vuelve a esta y pulsa **Reintentar** |
| **1 texto por decidir** | [Otra persona](people.md#si-cambiáis-el-mismo-texto), o tú en otra ventana, ha cambiado ese texto a la vez. Púlsalo y elige uno de los dos |
| **Ya no puedes cambiar este formulario** | Te han quitado el permiso, o lo han eliminado. Si algo no llegó a guardarse, pulsa **Copiar mis textos** |

Lo que cambias se queda en tu borrador. Si el formulario ya recibe respuestas, quien lo abre sigue viendo el de antes hasta que
[lo vuelves a publicar](publishing.md#cambiarlo-después).

### Sin conexión

Sigue escribiendo. Lo que cambies se guarda en el navegador de ese ordenador, también si cierras la página, y cuando vuelve la conexión se junta solo con lo que haya cambiado otra persona. Un aviso dice cuántos cambios había de cada
una, y **Ver los suyos** los enseña.

Mientras tanto no puedes publicar, ni subir imágenes. Si cierras la página, vuelve a abrir el editor **en ese mismo navegador** para que se guarde lo que falta.

## Con el teclado

Todo se puede hacer sin ratón.

| Teclas | Qué hacen |
|---|---|
| **Tab** e **Intro** | Ir a una parte y elegirla. Después, con **Tab** llegas a **Ir a sus propiedades** y a los botones para moverla, duplicarla o eliminarla |
| **Ctrl + Z** | Deshacer |
| **Ctrl + Mayús + Z**, o **Ctrl + Y** | Rehacer |
| **Ctrl + B**, **Ctrl + I** y **Ctrl + U** | Al escribir: negrita, cursiva y subrayado |
| **Ctrl + K** | Al escribir: poner o cambiar un enlace |
| **Alt + F10**, o **Mayús + Tab** | Al escribir: ir a los botones del formato. Con las flechas vas de uno a otro, y con **Escape** vuelves al texto |

En un Mac, **⌘** en lugar de **Ctrl**. Dentro de un campo deshacen lo que has escrito en él, como en cualquier programa.

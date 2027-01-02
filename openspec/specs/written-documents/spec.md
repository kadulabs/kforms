# written-documents Specification

## Purpose

Escribir una vez un certificado, una autorización o un resguardo, y que cada envío tenga el suyo con sus datos.

## Requirements

### Requirement: Escribir un documento en el formulario

Quien edita un formulario debe (MUST) poder escribir en él hasta diez documentos, con formato y listas, y poner donde quiera lo que se responda a una pregunta, lo que rellene la unidad, y el número, la fecha, la persona, el estado o todas las respuestas del envío. Cada dato se ve con su nombre y es una sola pieza.

#### Scenario: Poner un dato

- **GIVEN** un documento que dice «Puede ir a»
- **WHEN** pulsa **Dato**, busca «ciu» y elige «Ciudad»
- **THEN** «Ciudad» está en el texto, y con una sola pulsación se borra entera

#### Scenario: Con el teclado

- **WHEN** alguien que no usa el ratón abre la barra, escribe parte del nombre y pulsa Intro
- **THEN** el dato está donde escribía, y puede seguir escribiendo

#### Scenario: Una pregunta que ya no está

- **GIVEN** un documento con el dato de una pregunta
- **WHEN** se elimina esa pregunta
- **THEN** el hueco lo dice, y no se puede publicar hasta que se quita

### Requirement: Cada envío tiene los suyos

Cada documento debe (MUST) escribirse con lo que se respondió en ese envío y con el texto de la última versión publicada, cada vez que se abre. Las fechas van en letra. Una tabla sola en su línea sale como una tabla. Lleva el nombre de la universidad, y el número y la fecha del envío.

#### Scenario: Con los datos puestos

- **GIVEN** un documento que dice «Puede ir a {ciudad} el {día}»
- **WHEN** se abre el de alguien que respondió «Lisboa» y el 15/03/2027
- **THEN** pone «Puede ir a Lisboa el 15 de marzo de 2027»

#### Scenario: Algo que no se respondió

- **GIVEN** una línea que sólo tiene el dato de una pregunta que no es obligatoria
- **WHEN** alguien no la respondió
- **THEN** en su documento no está esa línea

#### Scenario: Se corrige una falta

- **GIVEN** un envío de ayer
- **WHEN** se corrige el texto del documento y se publica
- **THEN** el documento de ese envío sale corregido

### Requirement: Quién lee cada documento

Quien ve las respuestas debe (MUST) poder leerlos todos. Quien respondió, sólo los que no son para la unidad y, en una solicitud, los que son para el estado en que está. De los demás no debe (MUST NOT) recibir nada, ni siquiera que existen.

#### Scenario: Cuando se acepta

- **GIVEN** una autorización que es sólo para «Aceptada»
- **WHEN** se acepta una solicitud
- **THEN** quien la envió la encuentra en la página de lo que envió, y antes no estaba

#### Scenario: Mientras no está resuelta

- **GIVEN** la misma solicitud, todavía por revisar
- **WHEN** la abre quien ve las respuestas
- **THEN** puede leer la autorización, y pone que es un borrador

#### Scenario: Un documento de la unidad

- **GIVEN** un resumen que es sólo para la unidad
- **WHEN** quien respondió escribe su dirección
- **THEN** ve lo mismo que con uno que no existe

### Requirement: Leerlo sin cuenta

Si un formulario da algún documento a quien responde, quien lo envía sin su cuenta debe (MUST) recibir un enlace para volver a leerlo.

#### Scenario: Otro día sin cuenta

- **GIVEN** alguien que respondió sin cuenta y guardó su enlace
- **WHEN** lo abre al día siguiente
- **THEN** lee lo que respondió y sus documentos

### Requirement: Imprimir un documento

Cada documento debe (MUST) poder imprimirse o guardarse en PDF desde su página, y en el papel sólo está el documento.

#### Scenario: Guardarlo en PDF

- **WHEN** alguien pulsa **Imprimir o guardar en PDF**
- **THEN** sale el documento en hojas de papel, sin los botones ni los avisos, y cada hoja tiene su número

### Requirement: Documentos en varios idiomas

El título y el texto de un documento deben (MUST) poder traducirse como los demás textos del formulario. Quien respondió lo lee en el idioma de la página, si está traducido y, si no, en el original.

#### Scenario: En inglés

- **GIVEN** un documento traducido al inglés
- **WHEN** lo abre alguien que respondió en inglés
- **THEN** lo lee en inglés, con las fechas escritas como en ese idioma

### Requirement: Ver cómo queda un documento

Mientras se escribe un documento, quien edita el formulario debe (MUST) poder verlo como se leerá, con lo que acaba de escribir y sin publicar nada. Los datos son inventados o, si puede ver las respuestas, los de una de las cinco últimas. Puede elegir en qué estado está la solicitud y en qué idioma se lee.

#### Scenario: Antes de publicar

- **GIVEN** un formulario que nadie ha respondido
- **WHEN** quien lo escribe pulsa **Cómo queda** en un documento
- **THEN** ve la hoja con algo inventado en cada uno de sus datos

#### Scenario: Con una respuesta que ha llegado

- **GIVEN** un documento que dice «Puede ir a {ciudad}» y alguien que respondió «Lisboa»
- **WHEN** elige esa respuesta en **Con qué datos**
- **THEN** pone «Puede ir a Lisboa», y de la respuesta no cambia nada

#### Scenario: Traducido

- **GIVEN** un documento traducido al inglés
- **WHEN** elige ese idioma
- **THEN** lo lee en inglés, también la fecha y el pie

### Requirement: Datos que no saldrán

Si un documento lleva el nombre o el correo de quien responde y el formulario no los sabe, porque no pide la cuenta o porque es anónimo, el editor debe (MUST) decirlo mientras se escribe.

#### Scenario: Sin pedir la cuenta

- **GIVEN** un formulario que se responde sin cuenta
- **WHEN** alguien pone en un documento el nombre de quien responde
- **THEN** lee que no saldrá, y dónde se cambia

### Requirement: Lo que falta en un borrador

En un documento que todavía no lee quien respondió, lo que la unidad tiene que rellenar para resolver la solicitud, y está en blanco, debe (MUST) verse con su nombre entre corchetes.

#### Scenario: Falta el importe

- **GIVEN** un certificado que dice «una ayuda de {importe} para viajar», y el importe sin rellenar
- **WHEN** la unidad abre el borrador
- **THEN** pone «una ayuda de [Importe concedido] para viajar»

### Requirement: Cómo se escribe cada dato

Kadu Forms debe (MUST) dejar elegir cómo se escribe cada dato de un documento, entre las maneras que tiene según su tipo, y enseñar un ejemplo de cada una. Una fecha puede ir en cifras o con el día de la semana; una cantidad, sin su unidad o en letra; unas opciones, todas con sus casillas; y un nombre o un texto corto, en mayúsculas.

#### Scenario: Un importe en letra

- **GIVEN** un certificado que dice dos veces el importe concedido
- **WHEN** quien lo escribe pulsa el segundo y elige «En letra»
- **THEN** en el texto se lee «Importe concedido, en letra»
- **AND** en el documento de una persona con 900 € sale «900 € (novecientos euros)»

#### Scenario: Casillas marcadas

- **GIVEN** un dato de una pregunta con tres opciones, solo en su línea
- **WHEN** se escribe «Todas las opciones, con casillas»
- **THEN** sale cada opción en una línea, con la casilla marcada en las que eligió esa persona

#### Scenario: Elegirlo con el teclado

- **GIVEN** el cursor justo detrás de una fecha
- **WHEN** se va a la barra, se abre «Cómo se escribe el dato» y se pasa por las maneras con las flechas
- **THEN** cada una se ve en el texto, y con Intro se vuelve a él

### Requirement: Cantidades en letra sólo donde se sabe

Kadu Forms debe (MUST) escribir las cantidades en letra sólo en castellano, catalán, gallego e inglés, y sólo las que son de euros, de un tanto por ciento o sin unidad. En los demás casos deben salir en cifras.

#### Scenario: Un certificado en euskera

- **GIVEN** un certificado con el importe en letra, traducido al euskera
- **WHEN** alguien lo lee en euskera
- **THEN** el importe sale en cifras

### Requirement: Frases con condición

Una frase de un documento debe (MUST) poder salir sólo con unas respuestas, las mismas que se pueden pedir para que aparezca una pregunta. Si no se cumplen, no debe (MUST NOT) salir, ni dejar un hueco ni una línea en blanco. Mientras se escribe, la condición se lee delante de la frase.

#### Scenario: Ir a otro país

- **GIVEN** un permiso con la frase «Pide el visado», que sale sólo si en «País» se responde «Otro»
- **WHEN** alguien responde «Portugal»
- **THEN** su permiso no dice nada del visado, y no tiene ninguna línea vacía en ese sitio

#### Scenario: Seleccionarla y decir cuándo

- **GIVEN** el texto de un documento en el editor
- **WHEN** quien lo escribe selecciona una frase, pulsa «Sólo si…» y elige la pregunta y la respuesta
- **THEN** delante de la frase se lee «Sólo si País es Otro»

#### Scenario: Escribir detrás

- **GIVEN** una frase con condición al final de una línea
- **WHEN** alguien sigue escribiendo justo detrás
- **THEN** lo nuevo sale siempre

#### Scenario: La pregunta ya no está

- **GIVEN** una frase que depende de una pregunta
- **WHEN** se elimina esa pregunta
- **THEN** la frase se ve en rojo, y el formulario no se puede publicar hasta que se corrija

### Requirement: Frases con condición en cada idioma

Una traducción debe (MUST) tener las mismas frases con condición que el original. Si falta o sobra alguna, el formulario no se debe (MUST NOT) publicar: alguien leería en otro idioma algo que no es para él.

#### Scenario: Falta en la traducción

- **GIVEN** un permiso traducido al inglés, con una frase con condición sólo en el original
- **WHEN** se quiere publicar
- **THEN** se dice que en inglés no salen las mismas frases, y se lleva a esa traducción

### Requirement: Lo que depende de la unidad

Para quien respondió, una frase que depende de una pregunta de la unidad que todavía no puede leer debe (MUST) escribirse como si estuviera sin responder.

#### Scenario: Todavía no se ha resuelto

- **GIVEN** una frase que sale si el importe concedido es 500 € o más, y un importe de 600 € en una solicitud sin resolver
- **WHEN** quien la envió abre el documento
- **THEN** la frase no sale

### Requirement: Traer un documento que ya se tiene

Quien edita un formulario debe (MUST) poder traer un documento de Word o un PDF como uno de los que escribe el formulario, con su texto, su negrita y sus listas. Se debe (MUST) leer en el navegador, sin enviarlo a ningún sitio. Si no se puede leer, se debe (MUST) decir por qué y qué hacer.

#### Scenario: Un certificado en un Word

- **GIVEN** un `.docx` titulado «Autorización para viajar»
- **WHEN** quien edita el formulario lo elige en «Documentos»
- **THEN** el formulario tiene un documento más, con ese título y ese texto, abierto para corregirlo

#### Scenario: Un escaneado

- **GIVEN** un PDF que sólo tiene fotos de las páginas
- **WHEN** alguien lo elige
- **THEN** se le dice que no tiene texto y qué puede hacer, y el formulario no cambia

### Requirement: Los datos de sus huecos

En cada hueco del documento que se trae se debe (MUST) poner el dato que le corresponde si está claro cuál es. Si no lo está, o hay dos que valen igual, no se debe (MUST NOT) poner ninguno, y el hueco se queda.

#### Scenario: Está claro

- **GIVEN** un formulario que pregunta el DNI
- **WHEN** se trae un documento que dice «con DNI ________»
- **THEN** en ese sitio está lo que se responda a esa pregunta

#### Scenario: No está claro

- **GIVEN** un formulario que pregunta un teléfono propio y otro de contacto
- **WHEN** se trae un documento que dice «Teléfono: ________»
- **THEN** ahí sigue habiendo un hueco

#### Scenario: La fecha de la firma

- **GIVEN** un formulario que es una solicitud
- **WHEN** se trae un documento que acaba en `En Madrid, a __ de ________ de 20__`
- **THEN** la fecha es la del estado de la solicitud, y queda marcado que se lea cuando se acepte

### Requirement: Rellenar los huecos

Mientras se escribe un documento, se debe (MUST) ver dónde queda un hueco y cuántos hay, y se debe (MUST) poder ir de uno a otro y poner un dato en su lugar, también con el teclado. Un hueco no impide publicar: sale como está, para completarlo a mano.

#### Scenario: De uno en uno

- **GIVEN** un documento con dos huecos
- **WHEN** quien lo escribe pulsa «2 huecos» y elige un dato
- **THEN** el dato está donde estaba el hueco, y el botón dice «1 hueco»

#### Scenario: Escribir uno a mano

- **GIVEN** el texto de un documento
- **WHEN** alguien escribe «Firma: ________»
- **THEN** las rayas son un hueco como los demás

#### Scenario: Algo entre corchetes al publicar

- **GIVEN** un documento que dice «[cargo de quien firma]»
- **WHEN** se va a publicar el formulario
- **THEN** se dice qué queda y en qué documento, y se puede publicar igual

### Requirement: Un resguardo ya escrito

Quien edita un formulario debe (MUST) poder añadir de una vez un documento ya escrito con el número, la fecha y todo lo que se ha respondido. Si el formulario pide la cuenta y no es anónimo, debe (MUST) llevar también quién lo envió. Después es un documento como los demás.

#### Scenario: Con una pulsación

- **GIVEN** un formulario sin documentos
- **WHEN** quien lo edita pulsa «Añadir resguardo con lo respondido» y publica
- **THEN** quien responde puede leer e imprimir un resguardo con su número, su fecha y sus respuestas

#### Scenario: En dos idiomas

- **GIVEN** un formulario en castellano, traducido al inglés
- **WHEN** se añade el resguardo
- **THEN** está escrito en los dos idiomas

#### Scenario: Sin saber quién responde

- **GIVEN** un formulario que no pide la cuenta
- **WHEN** se añade el resguardo
- **THEN** no habla del nombre ni del correo de quien responde

### Requirement: El día de la semana en su idioma

El día de la semana de una fecha se debe (MUST) escribir en el idioma en que está el documento.

#### Scenario: Un documento en gallego

- **GIVEN** un documento en gallego con una fecha escrita con su día de la semana
- **WHEN** se abre el de un envío
- **THEN** pone «sábado, 2 de xaneiro de 2027»

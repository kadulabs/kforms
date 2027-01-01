# Crear un formulario con un documento

Si ya tienes la encuesta o la solicitud en un documento de Word o en un PDF, no hace falta que la escribas otra vez. Kadu Forms la lee, te enseña qué preguntas ha encontrado y de qué tipo le parece cada una, y crea el formulario
cuando le dices que está bien.

1. En **Mis formularios**, pulsa **Crear formulario**.
2. En **Desde un documento**, pulsa **Elegir un documento**. También puedes soltarlo en cualquier parte de la página.
3. Revisa lo que ha entendido y pulsa **Crear**. Se abre el [editor](editor.md) con un borrador tuyo.

**Si es un certificado o una autorización** que quieres dar con los datos de cada persona, no se empieza aquí: [se trae desde el editor](letters.md#traer-uno-que-ya-tienes).

**El documento no sale de tu ordenador**: se lee en el navegador, y lo único que llega al servidor es el formulario, cuando lo creas.

## Revisar lo que ha entendido

![La lista de lo que ha entendido de un documento: cada pregunta con sus opciones y su tipo, y resaltadas las que conviene mirar](../images/from-document.png)

Es una lista con todo lo que hay en el documento, en su orden. En cada línea puedes cambiar el **tipo** o quitarla. Lo que has quitado se queda en su sitio, y puedes **Recuperarlo** hasta que crees el formulario.

Las que tienen un fondo de color **conviene mirarlas**, y dicen por qué. No son errores, y puedes crear el formulario sin tocarlas. Si están bien, pulsa **Está bien**; si no, cambia su tipo. **Ir a la siguiente** te lleva de una a otra.

| Lo que dice | Qué mirar |
|---|---|
| No dice si se puede marcar más de una | En un papel, los cuadros valen para las dos cosas. Elige **Una opción** o **Varias opciones** |
| Estaba en una tabla | Que estén todas las frases y todas las respuestas |
| Parecen varias frases con las mismas respuestas | Lo mismo: se han juntado en una **Escala por filas** |
| Parecen dos preguntas en una | «¿Has venido? ¿Qué día?» se responde mejor por separado. En el editor puedes duplicarla y dejar una en cada sitio |
| No tiene número ni acaba en «?» | Puede ser una pregunta o un título. Si no se pregunta nada, elige **Explicación** |
| No trae las respuestas | Por cómo pregunta, parece de **Sí o no** |
| Sólo hay que contestarla a veces, o hace saltar a otra | En el editor puedes hacer que [aparezca sólo cuando toca](branching.md) |

## Qué reconoce

| En el documento | En el formulario |
|---|---|
| Una frase que acaba en «?», una línea con número o un hueco para escribir (`____`, `......`) | Una pregunta |
| Una lista con letras, círculos o cuadros debajo de una pregunta | Sus opciones. «Otro: ____» pide cuál |
| «Del 1 al 5», «puntúa de 0 a 10», `Nada 1 2 3 4 5 Mucho` | Una valoración, con lo que quiere decir cada extremo |
| Una tabla con las respuestas arriba y las frases a la izquierda | Una escala por filas |
| «Ordena de mayor a menor», «adjunta», «fecha de nacimiento», «hora de llegada» | Una pregunta para ordenar, un fichero, una fecha, una hora |
| «Correo», «teléfono», «DNI», «código postal», «cuenta bancaria», «página web» | Una pregunta de ese tipo, que se comprueba sola |
| Un solo cuadro con su frase, como «☐ He leído y acepto las normas» | Una casilla para aceptarlo, con el texto que tiene encima |
| Un asterisco o «(obligatoria)» | Obligatoria |
| Un título, o una línea en mayúsculas | El título de un bloque |
| Lo demás | Una explicación, que se lee y no se responde |

También entiende los documentos que se rellenan con Word o con el lector de PDF. No copia ni las imágenes ni los colores, y deja fuera lo que sólo sirve en papel: los números de página, lo que se repite en cada una y la línea de la fecha y la firma.

## Si no lo entiende bien

- **Con el Word sale mejor que con el PDF.** En un PDF sólo consta dónde está cada letra. Si tienes los dos, elige el Word.
- **Los cuadros y las rayas dibujados no se ven.** En un PDF pueden ser un dibujo, y no un signo. Las opciones se reconocen igual si van en una lista.
- **Los impresos con muchas casillas** salen peor que un cuestionario. A veces se tarda menos con [una plantilla](editor.md#con-una-plantilla).
- **Un PDF escaneado son fotos**, sin texto. Busca el Word del que salió, o pásalo antes por un programa que reconozca el texto.
- **Los Word antiguos** (`.doc`) no se pueden leer. Ábrelo y guárdalo como `.docx`.
- **Con contraseña**, guarda antes una copia que no la tenga.
- **Reconoce lo escrito en castellano, catalán, valenciano, gallego e inglés.** En otros idiomas encuentra las preguntas por sus signos, pero no sabe si pide una fecha o que se ordene algo. El formulario se crea en castellano. Si es
  otro, cámbialo en **Idioma original**, en [los idiomas](editor.md#traducirlo-a-otros-idiomas).

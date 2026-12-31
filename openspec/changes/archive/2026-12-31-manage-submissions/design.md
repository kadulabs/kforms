# Diseño

## Context

Una respuesta se guarda por los identificadores de sus preguntas, y se lee con la versión del formulario que se respondió. Los nombres de las preguntas y de
las opciones pueden cambiar de una versión a otra, y puede haber preguntas nuevas o que ya no están.

## Decisions

- **El servidor lee todas las respuestas del formulario en cada petición**, las convierte en textos con las mismas reglas que las enseñan, y después busca,
  ordena y devuelve cincuenta. Medido con catorce preguntas: 0,1 s con 10 000 respuestas y 0,5 s con 50 000. La hoja de cálculo es lo más lento: 0,4 s y 2 s. Si algún formulario necesita más, se guardará
  el texto ya hecho junto a la respuesta.
- **Las columnas son todas las preguntas que ha tenido el formulario.** Primero las de la última versión, en su orden y con sus nombres; después, las que ya
  no están. Así no desaparece nada de lo respondido.
- **Cada tipo de pregunta dice si su respuesta es un número, un día o un texto.** Con eso se ordena y se escribe en la hoja de cálculo. Un tipo nuevo no
  cambia nada más.
- **Se busca por palabras**, sin distinguir mayúsculas ni acentos, en el número de la respuesta y en todas sus columnas. Tienen que estar todas las palabras,
  en cualquier orden.
- **La búsqueda, el orden y la página están en la dirección.** Volver atrás funciona, y la respuesta abierta sabe cuál va antes y cuál después. El registro no
  guarda lo que va detrás de `?`.
- **Se descarga lo que se ha encontrado**, y en el mismo orden. Sin búsqueda, todo.
- **La hoja de cálculo la escribimos nosotros**, y `fflate` la comprime. Son seis ficheros XML cortos. Descartado: ExcelJS, que no publica una versión desde
  2023, y `write-excel-file`, que trae 39 paquetes y 16 MB. `fflate` tiene licencia MIT y no depende de nada.
- **En el CSV, un texto que empieza como una fórmula lleva delante un apóstrofo.** Si no, un programa de hojas de cálculo podría ejecutar lo que ha escrito
  quien responde. En la hoja de cálculo no hace falta, porque cada celda dice que es un texto.
- **La fecha se escribe con la hora de quien descarga**, que la dice su navegador: es la misma que ve en la tabla. En el JSON está en UTC.
- **El JSON lleva las respuestas como se guardan, y las definiciones de todas las versiones.** Es lo que necesita otro programa para no perder nada.
- **Cada ruta dice si hay que haber creado el formulario o basta con poder verlo**, igual que dice si hay que entrar. Se comprueba antes de que la ruta haga
  nada. Si el formulario no existe, la contestación es la misma que si no se puede ver.

## Risks / Trade-offs

- [Un formulario con muchísimas respuestas ocupa al servidor mientras se leen] → está medido hasta 50 000. Una consulta de más de diez segundos se corta.
- [El apóstrofo cambia lo que se escribió, por ejemplo en un teléfono que empieza por `+`] → sólo en el CSV, y la guía lo dice.

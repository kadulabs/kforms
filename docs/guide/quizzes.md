# Hacer un cuestionario

Un cuestionario es un formulario en el que las preguntas tienen puntos y una respuesta correcta. Sirve para un examen corto, para una práctica o para que cada persona compruebe lo que sabe.

Todo lo demás es igual: se escribe en el mismo editor, se publica y se comparte de la misma manera, y puede tener páginas, condiciones y [un tiempo máximo](settings.md#un-tiempo-máximo-para-responder).

> [!NOTE]
> Por ahora se pueden escribir los puntos, las respuestas correctas y las explicaciones, y quien responde ve cuánto vale cada pregunta. Kadu Forms todavía no calcula la nota.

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

## Quién ve las respuestas correctas

- **Quien responde, no.** Ve cuántos puntos vale cada pregunta, y nada más. Las correctas ni siquiera llegan a su navegador, así que tampoco las puede encontrar quien sepa buscar en él.
- **En la vista previa y [en papel](printing.md)** no salen. Puedes imprimir el cuestionario y repartirlo.
- **Quien puede [editar el formulario](people.md)** las ve y las puede cambiar.
- **Quien abre su [enlace de plantilla](sharing.md#como-plantilla)** también las ve, porque se lleva una copia entera. No lo compartas con quien vaya a responder.

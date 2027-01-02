# Hacer una convocatoria de ayudas

Una convocatoria tiene unas bases, un plazo, unos requisitos y unos méritos que dan puntos. Todo eso cabe en un formulario: quien no cumple los requisitos lo sabe antes de empezar, los puntos se suman solos y la comisión sólo los comprueba.

> [!NOTE]
> Sirve para pedir las ayudas y organizar el trabajo de la comisión. Presentar aquí una solicitud no es hacerlo en un registro oficial, y conceder o denegar una no es una resolución con validez legal. Si tu convocatoria lo necesita, sigue el procedimiento de tu universidad.

## Empezar con la plantilla

En **Crear formulario**, elige la plantilla **Convocatoria de ayudas**. Trae los requisitos, lo que se pide, los méritos con sus puntos y lo que rellena la comisión. Las cantidades son un ejemplo: pon las de tus bases.

Lo que está entre corchetes lo pones tú, como la dirección de las bases y el número de cada una. Si no están publicadas en ninguna web, añade el PDF con [**Añadir documento**](editor.md#dar-documentos-para-descargar).

## Los requisitos

Van en la primera página, cada uno con una pregunta de sí o no. Debajo hay un aviso que [no deja seguir](branching.md#avisar-o-no-dejar-seguir) a quien no cumple alguno, y le dice por qué. Así nadie pasa una hora rellenando algo que no puede pedir.

Si añades un requisito, añádelo también al aviso, en **Aparece sólo si…**, con **Basta una**: así sale en cuanto falla cualquiera.

## Los méritos y sus puntos

Cada clase de mérito es una [tabla](editor.md#tablas), con una fila por cada uno. Los puntos de cada fila salen solos, según lo que es y de qué año. Debajo está la suma, que no pasa del máximo.

![Una tabla de publicaciones: un libro de 2025 con 8 puntos, un artículo de 2024 con 5 y un capítulo de 2019 con 0, porque es demasiado antiguo. Debajo, los 13 puntos que suman](../images/merits.png)

| Qué quieres cambiar | Dónde está |
|---|---|
| Lo que vale cada cosa | En la columna **Puntos** de su tabla: `SI([Qué es: Libro]; 8; SI([Qué es: Artículo]; 5; 3))` |
| De cuántos años se cuentan | En la misma columna: lo de antes de `AÑO(HOY()) - 5` vale 0 |
| El máximo de cada clase | En el cálculo que hay debajo: `MIN(SUMA([¿Qué has publicado?: Puntos]); 40)` |
| Lo que se suma al final | En **Puntos por méritos** |

Si cambias una cantidad, cámbiala también en la explicación del bloque, que es lo que lee quien la pide. Cómo se escriben las fórmulas está en [Que se calcule solo](calculations.md).

**Pruébalo antes de publicar,** con el caso de alguien del año pasado, y mira si le salen los mismos puntos. Cuando lo hayas publicado y empiecen a llegar solicitudes, no cambies las fórmulas: las que ya han llegado se quedan con los puntos que tenían.

## El plazo

En **Ajustes**:

- Pon cuándo [se abre y se cierra](settings.md#abrir-y-cerrar-en-una-fecha), con su hora. No hace falta que estés delante.
- Pide que se responda con la cuenta, y marca [una por persona](settings.md#una-respuesta-por-persona).
- Si dejas [cambiar lo enviado](settings.md#cambiar-lo-enviado), quien la haya pedido la puede corregir hasta que se cierre, sin enviar otra.

## Valorarlas

Cada solicitud tiene un apartado **Para la comisión**, que quien la pide no ve mientras lo rellenáis:

1. Comprueba que están los justificantes. Si falta alguno, [pide que lo corrija](requests.md#pedir-que-se-corrija-algo).
2. Mira los **Puntos por méritos, comprobados**. Sale lo que suman los méritos que ha puesto: cámbialo si alguno no está justificado. Debajo se sigue leyendo lo que salía.
3. Pon los puntos por el interés del viaje. El total sale solo.

Son [preguntas para la unidad](submissions.md#lo-que-rellena-tu-unidad), así que también se pueden rellenar [en una hoja de cálculo](submissions.md#en-muchas-a-la-vez), con todas a la vez.

Para compararlas, en **Respuestas** pulsa dos veces la columna **Puntos en total**: quedan de más a menos. Después ponlas en **Concedida**, **En reserva** o **No concedida**. Entonces cada persona lee, en [Mis envíos](answering.md#si-es-una-solicitud), sus puntos y lo que se le concede.

## Publicar la lista

Cada solicitud tiene un número, como `K7QM-2VXD`, que sólo conocen quien la envió y vosotros. Una lista con los números y los puntos no dice a nadie quién es quién, y cada persona encuentra la suya:

1. [Descarga](submissions.md#descargarlas) la hoja de cálculo.
2. Deja sólo las columnas del número, el estado y los puntos. Comprueba que no queda ninguna con nombres, documentos de identidad o correos, **ni oculta ni en otra hoja**.
3. Publícala donde publiques las bases, mejor en PDF.

Si sois pocos, los puntos también pueden decir de quién es cada una: quizá baste con los números de las concedidas.

## El año que viene

En **Crear formulario**, elige **Una copia de otro tuyo**. Se copia todo lo que hay en el editor. Cambia los años, las cantidades y las bases, y pon el plazo otra vez en **Ajustes**, que no se copia.

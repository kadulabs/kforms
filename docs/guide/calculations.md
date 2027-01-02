# Que se calcule solo

Si una respuesta sale de las demás, nadie tiene que escribirla: lo que cuesta un viaje, los días que dura o la edad de quien se inscribe. Así no hay cuentas mal hechas, y quien responde ve el resultado antes de enviar.

## Añadir un cálculo

1. Escribe antes las preguntas con las que se calcula, como «¿Cuántas noches?» y «¿Qué habitación?».
2. Debajo, pulsa **Añadir pregunta** y elige **Cálculo**. En **Pregunta**, di qué es lo que sale: «Importe del alojamiento».
3. En **Cómo se calcula**, escribe la fórmula, como en una hoja de cálculo: `[¿Cuántas noches?] * 40`.
4. Abre **Pruébalo**, responde como lo haría cualquiera y mira si sale lo que esperas.

![El editor con un cálculo elegido. A la derecha, su fórmula: si la habitación es doble, las noches por 60,5, y si no, por 40. Debajo, una prueba con 3 noches y habitación doble, de la que salen 181,50 €](../images/calculation.png)

**No hace falta escribir los nombres.** En **Añadir una pregunta** están todas las que van antes, con sus opciones, y en **Añadir una función**, lo que hace cada una. Lo que pulsas se pone donde estabas escribiendo.

**Cálculo** da un número. Si lo que sale es una fecha, una hora o un texto, añade una pregunta de ese tipo y marca en ella **Se calcula**.

## Qué ve quien responde

El resultado, en el sitio de la pregunta, y cambia mientras responde. No lo puede cambiar, salvo que [se lo permitas](#si-lo-calculado-es-sólo-una-propuesta). Hasta que se puede calcular, pone «Se calcula con lo que respondas».

![Las preguntas de un viaje: del 10 al 13 de marzo, tres noches y habitación doble. Debajo, sin hueco para escribir, el importe, 181,50 €, y cuándo hay que entregar las facturas](../images/calculated.png)

- **Te llega como una respuesta más,** en la tabla, en la hoja de cálculo y en el resumen.
- **Nadie puede enviar otro resultado.** Al recibirlo se calcula otra vez, y vale lo que sale ahí.
- **Si cambia lo que envió,** se vuelve a calcular. Si cambias tú la fórmula, lo que ya te han respondido se queda como estaba.

## Si lo calculado es sólo una propuesta

A veces lo que sale es lo normal, pero no lo que vale siempre: el hotel ha costado más, o la vuelta es un día después. Marca **Se puede cambiar**, debajo de la fórmula.

El resultado le sale ya escrito. Mientras no lo toque, sigue cambiando con lo demás. Si escribe otra cosa, se queda la suya, y debajo lee lo que salía, con **Usarlo** para volver a ello.

![Las mismas preguntas, pero en el importe alguien ha escrito 200 €. Debajo pone «Calculado: 181,50 €», con el botón Usarlo](../images/proposed.png)

- **Tú ves las dos cosas.** Al abrir una respuesta, debajo de lo que puso sale lo calculado, si es distinto. En la hoja de cálculo hay siempre una columna más, **Calculado**, detrás de la de esa pregunta.
- **Lo que escriba se comprueba** como en cualquier pregunta: su mínimo, su máximo y sus decimales.
- **Si lo deja en blanco,** vale lo calculado. Si todavía no se puede calcular, puedes pedirle que lo escriba con **Obligatoria**.

## Ejemplos

| Qué quieres | Fórmula |
|---|---|
| Sumar varios gastos | `[Viaje] + [Alojamiento] + [Comidas]` |
| Un precio que depende de una opción | `SI([Habitación: Doble]; 60,5; 40) * [Noches]` |
| El total de una tabla de gastos | `SUMA([Gastos: Importe])` |
| No pasar de una cantidad | `MIN([Gastos]; 600)` |
| Un tanto por ciento | `[Importe] * 21%` |
| Cuántos días dura, con el primero y el último | `DÍAS.ENTRE([Primer día]; [Último día]) + 1` |
| La edad el día del viaje | `AÑOS.ENTRE([Fecha de nacimiento]; [Primer día])` |
| El último día para entregar algo | `SUMAR.DÍAS([Último día]; 30)` |
| Cuántas horas de reserva | `HORAS.ENTRE([Desde]; [Hasta])` |
| Una frase con lo respondido | `"Reserva de " & [Nombre] & " para el " & [Día]` |

## Cómo se escribe

Un nombre va entre corchetes, `[Noches]`, y una opción, detrás de su pregunta: `[Habitación: Doble]`. Da igual con mayúsculas o sin ellas, y con tildes o sin ellas. Los decimales van con coma, lo que se le da a una función se separa con punto y coma, y un texto va entre comillas.

| Signo | Qué hace |
|---|---|
| `+` `-` `*` `/` | Sumar, restar, multiplicar y dividir. Con paréntesis, lo que va antes |
| `%` | Tanto por ciento: `21%` es 0,21 |
| `=` `<>` `<` `<=` `>` `>=` | Comparar dos números, dos fechas, dos horas o dos textos. `<>` es «distinto» |
| `&` | Unir textos |

A una fecha se le pueden sumar y restar días: `[Último día] + 30`. Una fecha menos otra da los días que hay entre ellas.

### Números

| Función | Qué da |
|---|---|
| `SUMA(un número; otro; …)` | La suma |
| `PROMEDIO(un número; otro; …)` | La media |
| `MIN(uno; otro; …)` y `MAX(uno; otro; …)` | El menor y el mayor. También la primera y la última de varias fechas u horas |
| `REDONDEAR(un número; decimales)` | El más cercano. Sin decir los decimales, a la unidad |
| `REDONDEAR.MÁS(un número)` y `REDONDEAR.MENOS(un número)` | La unidad de arriba, y la de abajo |
| `CONTAR(una pregunta)` | Cuántas opciones se han marcado, cuántos ficheros se han adjuntado o cuántas filas tiene una tabla |

### Fechas y horas

| Función | Qué da |
|---|---|
| `HOY()` | El día en que se responde, en la universidad |
| `DÍAS.ENTRE(desde; hasta)` | Los días que pasan: del 10 al 12 van 2. Para contar los dos, suma 1 |
| `AÑOS.ENTRE(desde; hasta)` | Los años cumplidos, como una edad |
| `SUMAR.DÍAS(una fecha; días)` y `SUMAR.MESES(una fecha; meses)` | Otra fecha. Para ir hacia atrás, un número negativo |
| `AÑO(una fecha)`, `MES(una fecha)` y `DÍA.SEMANA(una fecha)` | Un número. Los días de la semana van del 1, el lunes, al 7, el domingo |
| `HORAS.ENTRE(desde; hasta)` y `MINUTOS.ENTRE(desde; hasta)` | Lo que pasa de una hora a otra: de las 9:30 a las 11:00 van 1,5 horas, o 90 minutos |
| `SUMAR.MINUTOS(una hora; minutos)` | Otra hora del mismo día |

### Según lo que se responda

| Función | Qué da |
|---|---|
| `SI(condición; si se cumple; si no)` | Una cosa u otra. Puede tener más condiciones: `SI([Noches] > 7; 30; [Noches] > 3; 35; 40)` |
| `Y(condición; otra; …)` y `O(condición; otra; …)` | Si se cumplen todas, o si se cumple alguna |
| `NO(condición)` | Si no se cumple |
| `ESTÁ.VACÍA(una pregunta)` | Si nadie la ha respondido, o no aparece |
| `SI.VACÍA(una pregunta; qué poner)` | Su respuesta o, si no hay, otra cosa |

Una condición es una comparación, una opción o una pregunta de sí o no: `SI([¿Vienes en coche?]; …)`.

### Textos

`MAYÚSCULAS(un texto)` y `MINÚSCULAS(un texto)` lo escriben así.

## Sumar las filas de una tabla

Si preguntas los gastos con [una tabla](editor.md#tablas), el total sale solo. Una columna se escribe como una opción, detrás de su pregunta: `[Gastos: Importe]`. En **Añadir una pregunta** están todas.

| Qué quieres | Fórmula |
|---|---|
| Cuánto suman | `SUMA([Gastos: Importe])` |
| Cuántas filas hay | `CONTAR([Gastos])` |
| En cuántas se ha puesto el importe | `CONTAR([Gastos: Importe])` |
| El gasto más alto | `MAX([Gastos: Importe])` |
| La primera fecha | `MIN([Gastos: Fecha])` |
| Una lista de nombres, en un texto | `"Firman: " & [Autores: Nombre]` |

Una columna tiene una cosa en cada fila, así que no se puede usar sola: `[Gastos: Importe] * 21%` no dice de qué gasto. Júntala antes, `SUMA([Gastos: Importe]) * 21%`.

El total cambia mientras se rellena la tabla. Con **Máximo** en el cálculo, nadie puede pasarse de lo que se paga.

## Calcular en cada fila

Una columna de una tabla también se puede calcular, con lo que se escriba en su fila. Así sale lo que se paga por cada viaje en coche, y nadie tiene que hacer la cuenta:

![Una tabla de dos viajes con su motivo, cómo se ha ido, los kilómetros y el billete. La última columna, el importe, está en gris con lo que sale en cada fila, y debajo de la tabla está el total](../images/row-calculation.png)

1. En las propiedades de la tabla, añade una columna de número, fecha, hora o texto **detrás** de las que vas a usar.
2. Marca en ella **Se calcula**.
3. En **Cómo se calcula**, escribe la fórmula con las otras columnas: `[Kilómetros] * 0,26`. En **Añadir una columna o una pregunta** están las que puedes usar.

| Qué quieres | Fórmula |
|---|---|
| El precio de varias unidades | `[Unidades] * [Precio]` |
| El kilometraje si se ha ido en coche, y si no, el billete | `SI([Transporte: Coche]; [Kilómetros] * 0,26; [Billete])` |
| Con un precio que se ha puesto antes de la tabla | `[Kilómetros] * [Precio por kilómetro]` |
| Las noches de cada viaje | `DÍAS.ENTRE([Ida]; [Vuelta])` |

Aquí las columnas van solas, sin el nombre de la tabla, porque se usa la casilla de esa misma fila. Para sumarlas todas, añade debajo de la tabla un cálculo con `SUMA([Viajes: Importe])`.

La plantilla [**Gastos de un viaje**](editor.md#con-una-plantilla) lo trae ya hecho.

En una fila en blanco no se calcula nada. Y con un **Máximo** en la columna, nadie puede pasarse en ninguna fila.

## Lo que está en blanco

- **En una suma, no cuenta.** Si alguien deja en blanco los taxis, se suma lo demás. Tampoco cuenta en `PROMEDIO`, `MIN` y `MAX`.
- **Un límite no es un resultado.** Con `MIN([Gastos]; 600)` no sale nada hasta que se responden los gastos: nadie se encuentra con 600 € por no haber puesto nada.
- **En lo demás, no sale nada** hasta que se responde. Si prefieres que cuente como cero, dilo: `SI.VACÍA([Noches]; 0) * 40`.
- **Una pregunta que no aparece** es como si estuviera en blanco.

Si el resultado te hace falta siempre, marca **Obligatoria** en las preguntas con las que se calcula.

## Qué más se puede hacer

- **Decir de qué es, y con cuántos decimales.** En **Unidad** pon `€`, y el resultado se redondea a los **Decimales** que digas.
- **No admitir un resultado.** Con **Mínimo** y **Máximo**, quien se pasa no puede enviar, y se le dice por qué. Si sólo quieres avisarle, añade [un aviso](branching.md#avisar-o-no-dejar-seguir).
- **Que algo dependa del resultado,** como cualquier otra respuesta: «¿Por qué cuesta tanto?», [sólo si](branching.md#que-algo-aparezca-según-una-respuesta) el importe es de 300 € o más.
- **Calcular con otro cálculo,** si va antes.
- **Usar las respuestas de otra página.** Vale cualquier pregunta que vaya antes, salvo las de ordenar y las escalas por filas.

> [!NOTE]
> Lo que escribes entre comillas no se traduce. Si el formulario está en varios idiomas, deja el texto en la pregunta y calcula sólo el número o la fecha.

## Si algo no está bien

Lo que falla se dice debajo de la fórmula en cuanto dejas de escribir, y el formulario no se puede publicar así.

| Qué pone | Qué hacer |
|---|---|
| Está sin terminar | Falta algo al final, como el otro número de una suma, o cerrar un paréntesis |
| No hay ninguna pregunta que se llame… | El nombre no es igual. Añádela desde la lista |
| No se entiende a partir de… | Ahí falta un signo o sobra algo. Entre dos nombres tiene que haber un `+`, un `*`… |
| Le falta algo, o le sobra | La función necesita otra cosa. Ahí mismo pone cómo se escribe |
| Ahí hay un número en cada fila | Es una columna de una tabla. Ponla dentro de `SUMA` o de otra función que junte sus filas |
| Hace falta un número, y hay una fecha | Lo que le das no es de ese tipo. Para contar los días de una fecha a otra, usa `DÍAS.ENTRE` |
| Sale una fecha, y esta pregunta es para un número | Añade una pregunta de fecha y marca en ella **Se calcula** |
| Depende de una pregunta que está después | Mueve el cálculo detrás de ella |
| Depende de una pregunta que ya no existe | La has eliminado. Quítala de la fórmula, o pulsa **Deshacer** |

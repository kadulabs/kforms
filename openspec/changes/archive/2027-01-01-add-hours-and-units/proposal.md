# Propuesta

## Why

Cuánto cuesta un viaje, qué parte se paga o cuántas horas a la semana se piden con un número que no dice de qué es. Quien responde escribe «300 €» y no se acepta, o escribe 300 sin saber si son euros. Y la hora de una cita se pide con un texto, en el que cada persona pone «a las 9», «9.00» o «por la mañana».

## What Changes

- **Un número puede decir de qué es** (RF-CAM-01): `€`, `%`, `kg`, `horas a la semana`. Se lee al lado del hueco, en los mensajes, en el papel y en las respuestas.
- **Quien escribe la unidad no se equivoca:** se quita, y queda el número.
- **Al descargarlo sigue siendo un número,** y la unidad va en el título de la columna.
- **Una pregunta de hora,** de 00:00 a 23:59, desde una hora y hasta otra si hace falta.
- **El resumen de las horas** es por tramos seguidos, como el de las fechas, y al publicarlo no se sabe a qué hora llega nadie.
- **Al empezar con un documento,** «Hora de llegada» es una pregunta de hora.
- **Los ejemplos** las usan donde hacían falta.

Está terminado cuando alguien pide el coste de un viaje en euros y la hora de llegada, y al descargar las respuestas puede sumar una columna y ordenar por la otra.

**Queda fuera:** sumar varias cantidades en el mismo formulario; la fecha y la hora en una sola pregunta, que son dos en la misma fila; y convertir monedas.

**Descartado:** *un tipo para el importe y otro para el porcentaje,* que son el mismo número con algo detrás. *Una lista cerrada de unidades,* en la que siempre falta la que hace falta. *Guardar la unidad con la respuesta,* que ya no se podría sumar.

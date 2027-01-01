# Propuesta

## Why

Muchos impresos piden un dato que sale de los demás: el importe de unas dietas, los días de un viaje o la edad. Hoy lo calcula quien responde, a veces mal, y quien lo recibe lo tiene que repasar.

## What Changes

- **Una pregunta de número, fecha, hora o texto se puede calcular** con las que van antes (RF-CAL-01). Nadie la rellena, y el resultado cambia al momento.
- **La fórmula se escribe como en una hoja de cálculo**, con los nombres de las preguntas y funciones para números, fechas, horas y textos, y según lo que se responda (RF-CAL-02).
- **En el editor** se añaden preguntas y funciones desde una lista, se dice qué está mal con palabras y se prueba con respuestas de ejemplo (RF-CAL-03).
- **El servidor repite el cálculo** y no mira el resultado que llega (RF-CAL-05).
- **Una fórmula sólo puede calcular**: no lee nada más que esas respuestas, y siempre termina (RF-CAL-06).

Está terminado cuando alguien hace un formulario con noches y tipo de habitación, y quien responde ve el importe sin escribirlo, y ese mismo importe llega a la tabla aunque alguien envíe otro por la API.

**Queda fuera:** proponer un resultado que se pueda cambiar (RF-CAL-04), sumar las filas de una tabla y usar datos de la universidad.

**Descartado:** *una biblioteca de fórmulas:* son grandes, traen cientos de funciones que aquí no valen y no saben de opciones ni de preguntas. *Elegir con desplegables:* para una suma de tres cosas ya son nueve. *Un tipo de pregunta aparte:* el número ya tiene unidad, límites, resumen y columna.

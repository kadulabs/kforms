# Propuesta

## Why

Si cada campus tiene sus edificios, hoy hace falta una pregunta de edificio por cada campus. Cuesta escribirlo, y luego el edificio sale repartido en varias columnas de la hoja de cálculo.

## What Changes

- **Las opciones de una pregunta pueden depender de la respuesta a otra** de antes (RF-LOG-10): cada opción dice con cuáles se ofrece, y la que no dice nada se ofrece siempre.
- **En el editor**, debajo de las opciones, hay una casilla, «No siempre las mismas», y para cada respuesta se marca lo que se ofrece con ella.
- **Quien responde** sólo ve las que puede elegir. Si no queda ninguna, la pregunta no aparece.
- **En papel** van juntas las que se ofrecen con la misma respuesta, y encima se dice con cuál, en los cinco idiomas.

Está terminado cuando alguien hace un formulario con dos campus y una sola pregunta de edificio, y quien responde no puede elegir uno del otro campus, ni en la pantalla ni por la API.

**Queda fuera:** que las opciones salgan de una lista de la universidad, y que dependan de dos preguntas a la vez.

**Descartado:** *una condición completa en cada opción:* con veinte edificios serían veinte condiciones. *Una lista de opciones por cada respuesta:* la biblioteca de los dos campus serían dos respuestas distintas.

# Propuesta

## Why

En una universidad, muchos formularios son en realidad exámenes cortos o comprobaciones: un test de cada tema, lo que hay que saber antes de entrar a un laboratorio. Hoy se pueden preguntar, pero no decir cuál es la respuesta correcta ni cuánto vale cada pregunta.

## What Changes

- **«Cuestionario»**, en el editor: un formulario se convierte en cuestionario al marcar una casilla, y vuelve a ser un formulario al quitarla (RF-CUE-01).
- **Los puntos de cada pregunta**, todos en una lista o uno a uno, con cuánto suman.
- **La respuesta o las respuestas correctas** de cada tipo de pregunta que las puede tener, y cómo se reparten los puntos cuando hay varias.
- **Un mensaje para quien elige cada opción**, y una explicación de la correcta (RF-CUE-03). Se traducen como lo demás.
- **Al publicar** se dice a qué preguntas les falta la correcta y cuáles tendrá que corregir una persona.
- **Quien responde** ve cuánto vale cada pregunta. Las respuestas correctas no salen del servidor.

Está terminado cuando se puede escribir y publicar un cuestionario con cualquier tipo de pregunta, y ninguna dirección que pueda abrir quien responde contiene las respuestas correctas.

**Queda fuera**, para los cambios siguientes: calcular la nota y enseñarla, corregir a mano, y los resultados.

**Descartado:**

- *Un tipo de formulario aparte.* Habría que decidirlo antes de empezar, y casi todo sería igual.
- *Mandar al navegador las respuestas correctas cifradas.* También tendría que ir la clave, y leerlas sólo costaría un poco más.
- *No dejar publicar si falta una correcta.* Quien da clase puede querer corregirla.
- *Puntos en una valoración o en una recomendación.* Una opinión no se acierta.

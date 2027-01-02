# Propuesta

## Why

Con 20 000 respuestas en un formulario, abrir la tabla tardaba 0,95 segundos, y abrir una sola, 0,87. Con la máquina ocupada era más del doble. Una encuesta a toda una universidad llega a esa cifra, y mientras el servidor prepara una página así, las demás personas esperan.

## What Changes

- La tabla, una respuesta, la bandeja y las descargas piden de una vez a la base de datos las notas, los cambios de estado y lo demás de todas las respuestas, en lugar de buscarlo una por una.
- «Mis formularios» cuenta de una vez las respuestas de todos los formularios de la persona.
- Lo que se lee en cada columna sólo se escribe para las respuestas que se enseñan, o entre las que se busca.
- La base de datos no compila las consultas, que tardaba más que hacerlas.
- `scripts/speed.ts` mide lo que tarda cada página, siempre con lo mismo.

Está terminado cuando, en la misma máquina, la tabla, una respuesta y «Mis formularios» tardan como mucho la tercera parte. Medido al acabar: 0,29 segundos la tabla, 0,24 una respuesta, y «Mis formularios», con 300, de 0,38 a 0,08.

## Queda fuera

- Las descargas grandes. La hoja de cálculo de 20 000 respuestas baja de 1,4 segundos a 0,9, y se pide pocas veces.

## Descartado

- **Una prueba que falle si tarda más de un tiempo.** Depende de la máquina y de lo que esté haciendo: fallaría sin motivo.
- **Guardar en memoria lo que ya se ha leído.** Habría que saber cuándo deja de valer, y son respuestas de personas.
- **Que la base de datos busque, ordene y cuente.** Lo que se lee en cada columna depende del tipo de pregunta y lo sabe `core`. Escribirlo otra vez en SQL sería tenerlo dos veces.

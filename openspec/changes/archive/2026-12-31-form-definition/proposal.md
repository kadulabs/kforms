# Propuesta

## Why

Todavía no hay forma de decir qué preguntas tiene un formulario, ni de saber si una respuesta vale. Lo necesitan tres partes a la vez: el
editor, la página donde se rellena y el servidor. Si cada una lo comprueba por su cuenta, tarde o temprano una acepta lo que otra rechaza, y
quien lo sufre es una persona que ya ha pulsado «Enviar».

Es la versión 0.2, según el [orden de trabajo](../../../../docs/development/architecture.md#el-orden-de-trabajo). La 0.3 la usa para enseñar un
formulario y recibir respuestas.

## What Changes

- El formato de un formulario: un documento JSON con páginas, bloques y preguntas (RF-DIS-06), donde cada pieza tiene un identificador que no
  cambia (RF-DIS-07).
- Los primeros tipos de pregunta: texto corto y largo, número, fecha, correo, una opción, varias opciones, y sí o no (RF-CAM-01, RF-CAM-03).
  Cada tipo es una pieza aparte, y añadir otro no cambia los que ya hay (RNF-06).
- Las restricciones de cada pregunta, con su ayuda y su propio mensaje (RF-CAM-20, RF-CAM-21).
- Dos comprobaciones de un formulario: si está bien escrito, que también tiene que cumplir un borrador, y si se puede responder.
- La comprobación de las respuestas, que es la misma en el navegador y en el servidor (RNF-03).

Está terminado cuando un formulario con todos los tipos de pregunta se lee de un fichero, y cada respuesta equivocada que se nos ocurra da un
mensaje que dice cómo corregirla.

**Queda fuera:**

- Ver un formulario en el navegador y guardar respuestas: es la 0.3.
- El editor, y los cambios que hace en la definición: la 0.5.
- El responsable, el resumen y el resto de la ficha (RF-DIS-11): llegan con la pantalla que los enseña. Añadirlos no cambia el formato.
- Que una pregunta dependa de otra. No es de esta etapa.

**Descartado:**

- *Una tabla para las páginas, otra para los bloques y otra para las preguntas.* Una versión publicada no cambia nunca, y un documento se
  guarda, se copia y se exporta entero.
- *JSON Schema para las respuestas.* Sabría decir que un texto es largo, pero no con palabras que ayuden, ni quitar los espacios que sobran.
- *Formatos de formulario que ya existen*, como el de SurveyJS o el de Form.io. Traen decenas de propiedades que no usamos, y cada una habría
  que respetarla o explicar por qué no.

## Capabilities

### New Capabilities

- `form-definition`: qué dice un formulario, cómo se escribe y cuándo está bien.
- `answers`: qué respuesta vale para cada tipo de pregunta, y qué se dice cuando no vale.

### Modified Capabilities

Ninguna.

## Impact

Nuevo: `packages/core`, y una página de la documentación con el formato. `core` usa TypeBox, que ya estaba en la lista de bibliotecas para la
API, así que cambia la regla de qué puede usar. No cambia nada de lo que ya funciona.

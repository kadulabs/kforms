# Propuesta

## Why

Ya se sabe describir un formulario y comprobar una respuesta, pero sólo lo puede ver quien programa. Rellenar es lo que hará más gente, casi
siempre una sola vez y a menudo desde el móvil. Cuanto antes se pueda probar, antes se sabrá qué no se entiende.

Es la primera mitad de la versión 0.3, según el [orden de trabajo](../../../../docs/development/architecture.md#el-orden-de-trabajo). La segunda
guarda lo que se envía, y trae la base de datos.

## What Changes

- Cada formulario tiene su dirección, y se abre sin tener cuenta (RF-CUM-02).
- Se rellena por pasos, con el progreso a la vista. Se puede volver atrás, también con el botón del navegador, sin perder nada (RF-CUM-10).
- Cada error aparece junto a su pregunta, y al avanzar, un resumen lleva a cada uno (RF-CUM-12).
- Lo que se escribe se queda en el navegador, para seguir más tarde (RF-CUM-11). También se puede borrar.
- El último paso enseña todas las respuestas, con la forma de cambiar cada parte (RF-CUM-16).
- La página de inicio tiene la lista de los formularios.
- Una instalación de prueba tiene formularios de ejemplo (RNF-07).

Está terminado cuando alguien abre un formulario de ejemplo en un móvil y lo rellena hasta el último paso, y también sólo con el teclado (RNF-04).

**Queda fuera:**

- Enviar. Es la segunda mitad de la 0.3: guardar la respuesta una sola vez, darle un número y frenar los abusos.
- Los formularios de una instalación de producción, que llegan con la base de datos. Hasta entonces, su lista está vacía.
- Buscar en la lista: hará falta con más de veinte.

**Descartado:**

- *Un formulario en una sola página larga.* Con quince preguntas, en un móvil no se ve cuánto falta.
- *Guardar el borrador en el servidor.* Obliga a guardar datos de alguien que aún no ha decidido enviarlos, y a identificarlo para devolvérselos.
- *No dejar avanzar, con «Siguiente» desactivado.* No dice qué falta.

## Capabilities

### New Capabilities

- `filling`: abrir un formulario con su dirección, rellenarlo por pasos y revisar lo que se ha puesto.

### Modified Capabilities

- `web-access`: la página de inicio tiene la lista de formularios.
- `form-definition`: un formulario puede tener un resumen, que es lo que se lee en esa lista.
- `installation`: la de prueba tiene ejemplos.

## Impact

Nuevo: `examples/`, dos rutas de la API y las páginas de rellenar. Entra una biblioteca que ya estaba propuesta, React Router, porque ahora hay varias
direcciones. La imagen lleva los ejemplos dentro.

# Propuesta

## Why

Las respuestas de un formulario son, muchas veces, la única prueba de que alguien pidió algo a tiempo. Una universidad no puede usar Kadu Forms si no sabe guardar
una copia, recuperarla y cambiar de versión sin miedo.

## What Changes

- `./kforms backup` guarda en un solo fichero las opciones, la versión, los formularios, las respuestas, las cuentas y el logotipo, sin parar nada.
- `./kforms restore` lo deja todo como estaba en esa copia, en la misma máquina o en otra.
- `./kforms upgrade` pasa a la versión del guion nuevo. Antes hace una copia, y si la versión nueva no arranca dice cómo volver (RNF-01).

Está terminado cuando se puede instalar, meter datos, actualizar, romper algo y recuperar la copia, y no falta nada.

**Queda fuera:**

- Hacer copias solas cada noche, llevarlas a otro sitio y borrar las antiguas. Cada universidad ya tiene con qué, y la guía dice cómo unirlo.
- Cifrar el fichero.
- Volver a una versión anterior conservando lo que ha llegado con la nueva.

**Descartado:**

- *Copiar los ficheros de la base de datos.* Hay que pararla, y no valen para otra versión de PostgreSQL.
- *Dos ficheros, uno por base de datos.* Es fácil quedarse con uno solo, y las respuestas no sirven sin las cuentas de quien las puede ver.
- *Volver solo a la versión anterior si la nueva no arranca.* A veces basta con corregir una opción, y volver atrás pierde lo que haya llegado. Lo decide quien
  administra.

## Capabilities

### Modified Capabilities

- `installation`: guardar una copia, recuperarla y cambiar de versión.

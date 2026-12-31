# Propuesta

## Why

Quien crea un formulario ya sabe cuántas respuestas tiene, pero no puede leerlas. Sin eso, Kadu Forms no sirve para nada todavía.

Es la segunda mitad de la versión 0.4, según el [orden de trabajo](../../../../docs/development/architecture.md#el-orden-de-trabajo).

## What Changes

- Una página con las respuestas de un formulario, en una tabla con una fila por respuesta (RF-GES-02).
- Se busca en ellas y se ordenan por cualquier columna (RF-GES-03).
- Se abre una respuesta y se pasa a la anterior o a la siguiente. Se puede imprimir.
- Se descargan en hoja de cálculo, CSV o JSON (RF-GES-08).
- Una página dice que no se puede ver algo que no es de quien lo abre.
- Una guía de uso explica todo eso a quien gestiona formularios.

Está terminado cuando, en una instalación de prueba, una persona de ejemplo envía una respuesta, otra entra, la busca, la abre y la descarga en una hoja
de cálculo que se abre bien.

**Queda fuera:**

- Compartir las respuestas con otra persona (RF-ADM-06): es el cambio siguiente.
- Borrar o corregir una respuesta, y elegir qué columnas se ven. No están en la primera etapa.

**Descartado:**

- *Buscar y ordenar en el navegador.* Tendría que recibir todas las respuestas para enseñar cincuenta.
- *Buscar y ordenar en la base de datos.* Lo que se busca es lo que se lee, como el texto de una opción, y eso lo sabe cada tipo de pregunta. Habría que
  escribirlo otra vez en SQL para cada uno.

## Capabilities

### New Capabilities

- `submissions`: ver, buscar, ordenar, abrir y descargar las respuestas de un formulario, y quién puede.

### Modified Capabilities

- `my-forms`: desde cada formulario se va a sus respuestas.

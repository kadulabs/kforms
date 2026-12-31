# Propuesta

## Why

Un formulario se puede rellenar hasta el último paso, pero no se puede enviar. Es lo que le falta para servir de algo a quien responde: saber que
su respuesta ha llegado, una sola vez, y tener un número por si pregunta por ella.

Es la segunda mitad de la versión 0.3, según el [orden de trabajo](../../../../docs/development/architecture.md#el-orden-de-trabajo).

## What Changes

- El último paso tiene un botón para enviar. Al terminar se ve un número, con la fecha y la hora del servidor (RF-CUM-17).
- Repetir un envío por un fallo de conexión devuelve el mismo número (RF-CUM-18).
- El servidor comprueba otra vez todas las respuestas (RNF-03).
- Hay un límite de envíos desde cada red y a cada formulario (RF-CUM-26).
- Un formulario de una sola página se envía desde ella, sin revisión.
- La instalación trae PostgreSQL, con su contraseña generada. Los formularios de ejemplo se cargan en la base de datos.

Está terminado cuando alguien rellena un formulario de ejemplo, lo envía con la conexión cortada a la mitad, lo repite, y en la base de datos hay una
sola respuesta con el número que ha visto.

**Queda fuera:**

- Ver las respuestas, que llega con el inicio de sesión en la 0.4.
- Las copias de seguridad y la actualización. Van antes de que una instalación de producción pueda tener formularios, que es en la 0.5.
- El correo con la copia de lo enviado, y la persona que responde: hacen falta el correo y las cuentas.

**Descartado:**

- *Un campo oculto y un tiempo mínimo contra los programas automáticos.* Estaban en la arquitectura. Engañan a los que rellenan cualquier página que
  tenga un formulario, y esos no llegan a enviar aquí, porque hay que ejecutar la aplicación. A cambio, un gestor de contraseñas puede rellenar el
  campo, y quien va rápido puede no llegar al mínimo.
- *Una imagen que descifrar, o un servicio que decide quién es una persona.* Es una barrera para mucha gente, o envía datos fuera.
- *Un número correlativo.* Diría cuántas respuestas hay, y dejaría probar con los de otras personas.

## Capabilities

### New Capabilities

- `sending`: enviar una respuesta, saber que ha llegado y frenar los abusos.

### Modified Capabilities

- `filling`: un formulario de una sola página no tiene revisión, y lo escrito se borra al enviarlo.
- `installation`: la base de datos y su contraseña.

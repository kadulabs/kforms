# Propuesta

## Why

Los formularios de prueba, y los de hace tres cursos, se quedan para siempre en «Mis formularios». No hay forma de quitarlos, y entre ellos cuesta encontrar los que se usan.

## What Changes

- **Eliminar un formulario** (RF-DIS-37) desde sus ajustes. Va a la papelera con sus respuestas, y nadie lo encuentra.
- **Deshacerlo** al momento lo deja como estaba.
- **La papelera** los guarda 30 días. Desde ahí se recuperan, cerrados, o se borran del todo.
- **Con `DELETE_SUBMISSIONS=no`** tampoco se eliminan los que tienen respuestas.

Está terminado cuando alguien elimina un formulario, lo recupera de la papelera tres semanas después y sus respuestas siguen ahí.

**Queda fuera:**

- Pasar un formulario a otra persona. Va con la edición entre varias.
- Eliminar varios a la vez.

**Descartado:**

- *Eliminarlo desde la lista.* Se haría sin querer, al lado de lo que se pulsa a diario.
- *Que vuelva abierto.* Quien lo recupera un mes después quizá no quiera recibir respuestas todavía.
- *Liberar su dirección mientras está en la papelera.* Un cartel ya impreso llevaría a un formulario distinto.

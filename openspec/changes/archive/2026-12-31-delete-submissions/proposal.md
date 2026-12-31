# Propuesta

## Why

Quien crea un formulario envía alguna respuesta de prueba antes de anunciarlo, y se queda para siempre entre las de verdad. Tampoco puede hacer nada cuando alguien le pide que borre sus datos, ni al acabar un curso con lo
que ya no hace falta conservar.

## What Changes

- **Eliminar una respuesta** (RF-GES-27) desde su página, después de confirmarlo. Con ella se van sus ficheros.
- **Eliminar todas las de un formulario** desde Ajustes, escribiendo cuántas son. Si llega otra mientras tanto, no se elimina ninguna.
- **Queda apuntado** quién las eliminó, cuándo y cuántas, y no lo que ponía.
- **La instalación puede impedirlo,** con `DELETE_SUBMISSIONS=no`.

Está terminado cuando quien creó un formulario elimina la respuesta de una persona, y esa persona puede volver a responder.

**Queda fuera:**

- Eliminar el formulario entero. Es el cambio siguiente.
- Marcar varias en la tabla y eliminarlas a la vez. Se haría sin haberlas leído.
- Eliminarlas solas al cabo de un tiempo.

**Descartado:**

- *Una papelera para las respuestas.* Quien pide que se borren sus datos espera que se borren.
- *Guardar en el registro el nombre de quien la había enviado.* Sería conservar lo que se acaba de borrar.

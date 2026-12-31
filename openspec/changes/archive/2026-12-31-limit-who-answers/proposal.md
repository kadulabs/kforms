# Propuesta

## Why

Con la cuenta puede responder toda la universidad. Muchas veces se pregunta sólo a un grupo, como el profesorado de un departamento, o a una lista de
personas, y lo que llega de los demás hay que quitarlo a mano.

## What Changes

- En **Ajustes** hay una tercera opción: sólo las personas y los grupos que se digan (RF-CUM-03).
- Las personas se añaden por su correo, y se pueden pegar muchas a la vez. No hace falta que hayan entrado antes.
- Los grupos son los del inicio de sesión de la universidad. Se eligen entre los que ya se conocen, o se escribe su nombre.
- Quien entra y no está en la lista ve de qué es el formulario, que no puede responderlo, con qué cuenta ha entrado y cómo entrar con otra.
- Si el formulario sale en la página de inicio, sólo lo ve ahí quien está en la lista (RF-CUM-04).

Está terminado cuando alguien limita un formulario a un grupo y a una persona, las dos partes pueden responderlo, y otra persona que entra no.

**Queda fuera:**

- Avisar por correo a quien se añade.
- Saber quién de la lista no ha respondido todavía.
- Buscar personas que no han entrado nunca en el directorio de la universidad: Kadu Forms no lo ve.

**Descartado:**

- *Enseñar la lista de todas las personas de la universidad para elegir.* Kadu Forms sólo conoce a quienes ya han entrado, y no tiene por qué contar quiénes
  son a cualquiera que cree un formulario.
- *Guardar de quién es cada correo al añadirlo,* como al compartir las respuestas. Aquí la lista es de direcciones: vale para quien tenga esa dirección, y se
  lee igual que se escribió.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `respondents`: una lista de personas y de grupos, y qué ve quien no está en ella.
- `publishing`: quién ve en la página de inicio un formulario limitado.

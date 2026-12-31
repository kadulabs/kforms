# Propuesta

## Why

Casi todo lo que pide una universidad tiene un plazo. Hoy, quien gestiona un formulario tiene que acordarse de abrirlo y de cerrarlo a su hora, y quien llega
tarde lee siempre lo mismo, aunque haya otra convocatoria.

## What Changes

- En **Ajustes** se puede poner cuándo se abre y cuándo se cierra un formulario, con su fecha y su hora (RF-CUM-07). Lo que se deje vacío se sigue haciendo con el
  botón.
- Quien llega antes lee cuándo se abre. Quien lo está rellenando ve hasta cuándo puede enviarlo (RF-CUM-08).
- Se puede escribir un mensaje para quien llega cuando está cerrado (RF-CUM-08).
- **Mis formularios** y **Publicar** dicen si está programado, y hasta cuándo recibe respuestas.

Está terminado cuando un formulario se abre y se cierra solo a su hora, y quien llega antes o después lee lo que tiene que saber.

**Queda fuera:**

- Un tiempo máximo para responder.
- Avisar por correo de que se abre o de que va a cerrarse.
- Plazos distintos para personas distintas.

**Descartado:**

- *Un proceso que abra y cierre a la hora.* Si el servidor estuviera parado en ese momento, no se cerraría. La fecha se mira cada vez que alguien abre o envía.
- *Dar unos minutos más a quien ya estaba rellenando.* Si hay un plazo, es el mismo para todo el mundo. Lo que se hace es decir antes hasta cuándo se puede.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `publishing`: abrir y cerrar en una fecha, y el mensaje de cuando está cerrado.
- `respondents`: qué se dice del plazo a quien responde.

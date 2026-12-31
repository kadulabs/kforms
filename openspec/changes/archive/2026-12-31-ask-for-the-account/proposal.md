# Propuesta

## Why

Hoy puede responder cualquiera que tenga la dirección, y no se sabe quién ha sido. Una universidad pregunta muchas veces sólo a su gente, y necesita
saber quién responde, o asegurar que cada persona lo hace una vez, también cuando es anónimo.

## What Changes

- Quien crea un formulario decide quién puede responderlo: cualquiera que tenga la dirección, como hasta ahora, o quien entre con su cuenta (RF-CUM-03).
- Si pide la cuenta, se guarda quién responde, y se le dice antes de empezar. Quien ve las respuestas ve también el nombre y el correo, en la tabla, en
  cada una y en lo que descarga.
- Puede pedir que las respuestas sean anónimas aunque se entre con la cuenta: no se guarda quién responde, y también se dice antes (RF-CUM-06).
- Puede limitarlas a una por persona, sean anónimas o no (RF-CUM-05).
- Todo eso se decide en una página nueva, **Ajustes**, y vale desde que se cambia, sin publicar otra vez. A esa página pasan dejar de recibir respuestas y salir en
  la página de inicio, que estaban en **Publicar**. En **Publicar** queda un resumen.

Está terminado cuando alguien pide la cuenta en un formulario, otra persona entra y lo responde una sola vez, y quien lo creó ve quién ha sido, o no lo ve si
es anónimo.

**Queda fuera:**

- Limitarlo a unas personas o a unos grupos. Es el cambio siguiente.
- Que cada persona vea lo que ha enviado, y que lo pueda cambiar.
- Abrir y cerrar en una fecha.

**Descartado:**

- *Que los ajustes formen parte de lo que se publica.* Para cerrar un formulario o pedir la cuenta habría que publicar también lo que está a medio cambiar en el
  editor. Por eso tampoco van en el fichero de la definición, ni en una copia: la copia empieza abierta a cualquiera, y se dice al publicarla.
- *Guardar quién responde si ha entrado, aunque el formulario no pida la cuenta.* Quien responde a un formulario abierto no espera que se sepa quién es.
- *Una respuesta por persona sin pedir la cuenta,* con una marca en el navegador. Se salta abriendo otro, y daría una seguridad que no existe.

## Capabilities

### New Capabilities

- `respondents`: quién puede responder un formulario, qué se guarda de cada persona y qué se le dice.

### Modified Capabilities

- `submissions`: quién ha enviado cada respuesta, en la tabla, en cada una y en las descargas.
- `signing-in`: responder necesita cuenta si el formulario la pide.
- `publishing`: lo que no depende de publicar pasa a **Ajustes**.

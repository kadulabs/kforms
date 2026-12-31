# Propuesta

## Why

Quien crea un formulario pone en su presentación cuánto se tarda, y no tiene forma de saber si es verdad. Tampoco puede distinguir una respuesta pensada de una que se envió en diez segundos.

## What Changes

- **De cada respuesta se guarda cuándo se empezó** (RF-GES-09): cuando se abrió el formulario, también si después se dejó a medias.
- **Al abrir una respuesta** pone cuánto tardó: «Tardó 4 min».
- **En las descargas** hay una columna más, **Empezada**, y en la `.json`, `startedAt`.

Está terminado cuando alguien abre un formulario, lo envía seis minutos después, y quien lo creó lo lee en la respuesta y en la hoja de cálculo.

**Queda fuera:**

- Cuánto suele tardar todo el mundo. Va con el resumen de las respuestas.
- Descontar las pausas. Habría que vigilar qué hace quien responde mientras tiene la página abierta.

**Descartado:**

- *Que el navegador diga a qué hora se empezó.* El reloj de un ordenador puede ir mal, y saldrían respuestas enviadas antes de empezarlas. Dice cuánto hace, y la hora la pone el servidor.
- *Avisar al servidor al abrir el formulario.* Se guardaría algo de quien lo abre y no responde.

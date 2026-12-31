# Propuesta

## Why

Después de arrancar el servidor, la primera persona que abre un formulario espera medio segundo de más, y casi uno si tiene tiempo máximo. Ese tiempo se va en preparar cómo se escribe cada tipo de pregunta, y mientras tanto no se atiende a nadie más.

## What Changes

- El servidor manda la definición del formulario como está guardada, sin volver a repasarla: ya se comprueba entera al guardarla.

Medido en el mismo ordenador, la primera respuesta pasa de 460 a 50 ms, y la de un formulario empezado, de 970 a 12.

**Queda fuera:** lo que se recibe se sigue comprobando igual.

**Descartado:** *pedir cada ruta al arrancar, para que ya esté preparada.* El servidor tardaría varios segundos más en atender.

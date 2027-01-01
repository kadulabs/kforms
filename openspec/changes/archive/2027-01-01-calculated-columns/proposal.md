# Propuesta

## Why

En una liquidación de viajes, cada fila tiene su cuenta: los kilómetros por su precio, las unidades por lo que cuesta cada una. Ahora la hace a mano quien responde, y la comprueba quien la recibe.

## What Changes

- **Una columna de número, fecha, hora o texto se puede calcular** con las columnas que van antes en su fila y con las preguntas que van antes de la tabla (RF-CAL-02).
- **Sale al momento en cada fila,** nadie la puede escribir, y el servidor la repite al recibirla.
- **En el editor** se escribe como cualquier otro cálculo, con los nombres de las columnas, y se puede probar.
- **Se puede sumar** con un cálculo debajo de la tabla, y tener un mínimo y un máximo en cada fila.

Está terminado cuando alguien escribe los kilómetros de dos viajes y lee lo que se le paga por cada uno, y por los dos.

**Queda fuera:** que quien responde pueda cambiar lo que sale en una columna, y usar lo que hay en otra fila.

**Descartado:** *escribir `{trips:distance}` también dentro de la tabla:* fuera significa toda la columna, y dentro significaría sólo una casilla.

# Diseño

## Context

Una respuesta es un documento pequeño que se comprueba entero y se guarda en una transacción. Un fichero puede ser mil veces mayor, tarda en llegar y no se puede comprobar sin leerlo. No caben en la
misma petición.

## Decisions

- **Un fichero llega solo, antes que la respuesta,** y se queda sin dueño hasta que se envía. En la respuesta van su identificador y su nombre, así que lo demás sigue igual: lo que se guarda en el
  navegador, el tiempo máximo, cambiar un envío y no duplicar.
- **Se guardan en la base de datos,** en trozos de 1 MB ([D29](../../../../docs/development/decisions.md)). El trozo que llega se escribe y se manda al antivirus a la vez, y en la memoria no hay nunca un
  fichero entero.
- **El identificador es la llave.** No se puede adivinar, no se escribe en los registros y no sirve para leer el fichero: sólo para ponerlo en una respuesta o para borrarlo. Así funciona igual con
  cuenta y sin ella, y en un formulario anónimo no hay que apuntar quién lo ha subido.
- **Lo que dice el navegador de un fichero no se usa.** Al enviar, el nombre y el tamaño salen de la base de datos, y se comprueban otra vez con la pregunta.
- **ClamAV, en su propio contenedor** ([D30](../../../../docs/development/decisions.md)). Se habla con él por la red interna con su propio protocolo, que son veinte líneas. Si no contesta, el fichero no se
  guarda.
- **Se descargan siempre, y nunca se abren en la página.** Un HTML o un SVG de un desconocido, abierto en la dirección de la universidad, podría hacer cosas en nombre de quien lo abre.

## Risks / Trade-offs

- **La base de datos crece mucho, y las copias con ella.** La guía de instalación dice cómo calcularlo.
- **El antivirus ocupa 1 GB de memoria,** más que todo lo demás. En una instalación de prueba no arranca.
- **Lo que se deja sin enviar ocupa sitio siete días.** Es lo que se tarda en volver a un formulario a medias. Quien borra lo que ha escrito, o quita el fichero, lo libera en ese momento.
- **El límite por red se cuenta en memoria,** y al reiniciar el servidor empieza de cero.

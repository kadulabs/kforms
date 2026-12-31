# Propuesta

## Why

Casi todos los trámites de una universidad piden un documento: una carta, un expediente, una foto. Hoy hay que pedir que lo manden aparte por correo, y luego alguien tiene que juntar cada fichero con
su respuesta.

## What Changes

- Un tipo de pregunta nuevo, **Fichero** (RF-CAM-17), que admite uno o varios, de los tipos y con el tamaño que diga quien crea el formulario (RF-ADJ-01).
- Cada fichero **se sube al elegirlo**, con lo que falta a la vista. Si algo va mal, se dice en su línea y se puede reintentar.
- **Un antivirus los mira todos** antes de guardarlos (RF-ADJ-04). Viene con la instalación, y se puede quitar.
- **Sólo los descarga quien puede ver la respuesta**, y quien la envió con su cuenta (RF-ADJ-05).
- El guion que instala tiene dos opciones más: `ANTIVIRUS` y `LARGEST_FILE`.

Está terminado cuando se puede pedir un fichero desde el editor, adjuntarlo desde un ordenador y desde un móvil, y descargarlo en la respuesta; y cuando la copia de seguridad los lleva dentro.

**Queda fuera:** descargar todos los de un formulario en un `.zip`, que va en otro cambio, el de la incidencia 53; ver el fichero sin descargarlo; y ofrecer un modelo para rellenar.

**Descartado:**

- *Subirlos al enviar.* Quien tiene mala conexión no sabría hasta el final si van a llegar, y un fallo obligaría a empezar de nuevo.
- *Mirar qué hay dentro para saber de qué tipo es.* No da más seguridad, porque un PDF de verdad también puede ser dañino, y rechaza ficheros buenos de programas poco habituales. Se mira el final
  del nombre, y del contenido se ocupa el antivirus.
- *Pedir la cuenta para adjuntar.* Lo decide cada formulario, como con lo demás. Para que nadie llene el disco hay un límite de lo que se sube desde cada red.

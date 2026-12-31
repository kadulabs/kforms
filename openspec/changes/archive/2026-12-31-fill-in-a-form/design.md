# Diseño

## Context

`core` ya comprueba una página o el formulario entero. Aquí está lo que hubo que elegir para ponerlo en un navegador.

## Decisions

- **El paso está en la dirección** (`?step=2`), así que funcionan los botones de atrás y adelante del navegador. Se calcula hasta dónde se puede llegar
  con lo que hay respondido: quien abre `?step=4` sin haber rellenado el 1, llega al 1. No se guarda en ningún sitio por dónde iba.
- **Se guarda lo que se ha escrito, y no la respuesta ya comprobada.** Quien deja «25 o» a medias lo encuentra igual al volver.
- **Un número se escribe en un campo de texto**, con el teclado de números en el móvil. Los campos de número del navegador cambian el valor con la rueda
  del ratón, y dejan vacío lo que no entienden, sin decir por qué.
- **Al salir de una pregunta en blanco no se dice nada.** El aviso de que falta aparece al pulsar «Siguiente». Decirlo antes regaña a quien sólo está
  mirando. Los demás errores sí aparecen al salir de la pregunta, y se van en cuanto se corrigen.
- **El error espera a que termine el clic.** Al pulsar un botón, primero se sale del campo. Si el error apareciera en ese momento, empujaría el botón y
  el navegador olvidaría el clic.
- **El ancho de cada pregunta no se elige en el formulario**: sale de su tipo y de lo que dice. Una fecha ocupa un cuarto de la fila; un texto largo,
  toda. Así caben más preguntas a la vez, y quien crea el formulario no tiene que pensar en ello. En una ventana estrecha, cada una va en su fila.
- **Los campos son los del navegador**: funcionan con cualquier teclado y con cualquier lector de pantalla, y en el móvil abren el calendario y la lista a
  los que cada persona está acostumbrada. Descartado, para esta página: una biblioteca de componentes.
- **La dirección de un formulario va detrás de la barra, sin nada en medio** (`/material-audiovisual`), porque se dice por teléfono y se escribe en carteles.
  A cambio, hay unas pocas palabras reservadas.
- **Los ejemplos son ficheros con el formato de siempre**, y su nombre es su dirección. Cuando se puedan importar formularios, servirán igual.

## Risks / Trade-offs

- [En un ordenador compartido, lo escrito se queda en el navegador] → la página lo dice, y tiene un botón para borrarlo. Al enviar se borrará solo.
- [Si el formulario cambia mientras alguien lo rellena, el borrador puede tener respuestas a preguntas que ya no están] → no se usan. Las que siguen
  estando se conservan, porque su identificador no cambia.

# Diseño

## Context

La comprobación de las respuestas está en `core`, y la usan igual el navegador y el servidor. Si cada uno decidiera por su cuenta qué aparece, podrían no coincidir: alguien no podría enviar por una
pregunta que no ve.

## Decisions

- **`seenWith(form, values)` da el formulario que ve una persona,** sin lo que no le aparece. Lo demás recibe un formulario normal y no sabe nada de condiciones: comprobar, revisar, enviar la
  copia por correo y leer una respuesta.
- **Se recorre de principio a fin.** Una condición o un salto sólo miran hacia atrás y hacia delante, así que basta una pasada. Una pregunta que no aparece no cuenta como respondida, y lo que depende de
  ella tampoco aparece.
- **Cada tipo de pregunta dice cuáles son sus respuestas contadas,** con `outcomes`. Las condiciones y los saltos no conocen los tipos, y uno nuevo se puede usar en ellos sin cambiarlos.
- **El salto está en la pregunta,** en `goTo`, y no en la opción. Vale igual para sí o no y para una valoración, que no tienen opciones.
- **`routeOf` dice por dónde va quien está respondiendo,** y dónde deja de saberse. Las páginas de después de la primera pregunta sin responder que decide algo no se enseñan como seguras.
- **El fichero se lee aunque una condición no tenga sentido,** y se dice al revisar, como con los límites que se contradicen. Un borrador a medias se tiene que poder guardar.

## Risks / Trade-offs

- **Un camino puede quedar sin salida para nadie.** Al revisar se recorren todos los saltos, y una página a la que no se llega es un error. No se prueban todas las combinaciones de respuestas: una
  condición que nunca se cumple porque depende de otra que lo impide no se detecta.
- **Lo que deja de aparecer se queda en el navegador.** No se envía, y se borra con lo demás al enviar o al empezar de nuevo.

# Diseño

## Context

El formato de un formulario ya existe, y el navegador ya sabe enseñar cada pregunta. Falta cambiarlo por partes, guardar lo que está a medias y no perder nada.

## Decisions

- **Los cambios son funciones de `core`.** Añadir, cambiar, duplicar, mover y quitar reciben el formulario y el identificador de una de sus partes, y devuelven
  otro formulario. Se prueban sin navegador. Una página, un bloque y una pregunta son lo mismo para ellas: algo que está en una lista.
- **Los identificadores nuevos son al azar,** como `q-x7k2m9pt`. Con números seguidos se volvería a usar el de una pregunta eliminada, y las respuestas
  antiguas pasarían a ser de otra. No salen del texto porque la pregunta se crea antes de escribirlo.
- **El borrador es una columna de `forms`,** con su revisión. Al guardar se dice de cuál se partía. Si no es la última, el servidor no lo guarda. Si lo que
  llega es lo que ya hay, dice que sí: es una petición que se repite porque no llegó la respuesta.
- **El borrador se guarda entero,** y no el cambio. Un formulario muy largo ocupa unas decenas de kilobytes, y así no hay que aplicar los cambios en orden en
  dos sitios.
- **Se guarda un segundo después de dejar de escribir,** con una petición a la vez. Al ir a otra página se guarda antes de salir.
- **Deshacer guarda los formularios anteriores,** con lo que estaba elegido en cada momento, para enseñar lo que ha cambiado. Lo que se escribe seguido en un
  mismo campo es un solo paso. Mientras se escribe en un campo, Ctrl+Z es el del navegador.
- **Todas las direcciones están en una tabla,** `form_addresses`, con las antiguas. Su clave impide que dos formularios tengan la misma, también si una dejó
  de usarse. Las de un formulario que nunca se ha publicado no se conservan, porque nadie las tiene.
- **La dirección no se guarda sola,** sino al salir de su campo o al pulsar Intro. A medio escribir sería otra dirección.
- **Las preguntas del centro son las de verdad,** con `inert` y un botón encima que las elige. No puede haber diferencias con lo que verá quien responda.
- **Un valor que no vale no llega al formulario.** «doce» en un mínimo se queda en su campo, con el error debajo, y en el formulario sigue el anterior.
- **Si la sesión termina mientras se edita,** la página no se va a la de entrar, porque se perdería lo último. Lo dice, y se entra en otra pestaña.

## Risks / Trade-offs

- [Un `409` sólo dice que alguien ha guardado otra cosa, y hoy sólo puede ser la misma persona en otra ventana] → se elige con cuál seguir. Cuando varias
  personas puedan editar un formulario habrá que decir quién ha sido.
- [Quitar una pregunta no pide confirmación] → se puede deshacer, y las respuestas que ya hay no cambian.
- [Lo deshecho se pierde al salir del editor] → lo guardado, no.

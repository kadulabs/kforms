# Diseño

## Context

La definición de un formulario es un documento JSON que se guarda a la vez que se escribe, se copia en cada versión y se envía a cada persona que responde. Una foto de un móvil ocupa varios megabytes.

## Decisions

- **La definición lleva la huella SHA-256 de la imagen,** con su ancho, su alto y lo que se ve en ella. El contenido está en una tabla, una sola vez. Con el tamaño se le guarda el sitio, y lo que hay
  debajo no se mueve cuando llega.
- **En la definición no va el nombre del fichero.** La lee quien responde, y un nombre puede decir más de lo que se quería.
- **Se sube sin decir de qué formulario es.** Así, el que llega en un fichero sube antes sus imágenes, y la petición que lo crea sigue siendo pequeña: el servidor lee el cuerpo de una petición antes
  de saber quién la hace.
- **La reduce el navegador,** a 2000 píxeles en su lado más largo, o a 800 en una opción. Una foto siempre se vuelve a escribir, aunque no haga falta reducirla, para que pierda el lugar donde se
  hizo. Un PNG que ya cabe se deja como está, porque volver a escribirlo lo haría más grande.
- **Cuando llega, se pone en el formulario que haya en ese momento,** y no en el que había al elegirla: mientras tanto se puede seguir escribiendo.
- **Al cambiar una imagen por otra se borra lo que se veía.** Un texto que describe otra imagen es peor que ninguno.
- **En una opción, la imagen se lee después del nombre,** aunque se vea antes: así, quien no la ve oye primero qué está eligiendo.
- **Una que nadie usa dura siete días.** Se anota cuándo hizo falta por última vez, y sólo se buscan dentro de los formularios las que pasan de ese tiempo.

## Risks / Trade-offs

- **Quien tenga la dirección de una imagen puede verla,** aunque el formulario sea un borrador o esté limitado a una lista. La huella no se puede adivinar, y pedir permiso para cada imagen impediría
  que el navegador las guarde. La guía avisa de que no se pongan imágenes confidenciales.
- **Los datos ocultos sólo los quita el editor.** Quien suba una foto enviando la petición a mano la guarda como es.

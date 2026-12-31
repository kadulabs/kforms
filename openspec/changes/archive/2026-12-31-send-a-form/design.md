# Diseño

## Context

Es la primera vez que Kadu Forms guarda algo. Aquí está lo que hubo que elegir para que no se pierda ni se repita.

## Decisions

- **La clave para no duplicar la pone el navegador**, y la guarda con el borrador antes de enviar. Así, quien cierra la página y vuelve a intentarlo usa la
  misma. Si después cambia una respuesta, la clave es otra: ya no es el mismo envío, y perder el cambio sin decirlo sería peor que tener dos.
- **La misma clave con otras respuestas se rechaza.** Nuestra página no lo hace nunca, así que es un error de quien llama.
- **Se comprueba contra la versión que se abrió.** El navegador la dice al enviar. Si mientras tanto se ha publicado otra, la respuesta vale igual.
- **El número son ocho letras y cifras al azar**, como `K7QM-2VXD`, sin vocales ni signos que se confundan. Se puede dictar por teléfono, no forma palabras
  y no dice cuántas respuestas hay.
- **Los límites se cuentan en la memoria del servidor**, que es un solo proceso. No se guarda ninguna dirección de red. Al arrancar se empieza de cero.
- **El límite de una red es alto: 300 envíos en diez minutos.** Un aula, o un campus entero, puede salir a Internet con una sola dirección. El de un
  formulario es de 6000 en diez minutos, y protege la base de datos.
- **Las consultas se escriben en SQL, con `pg`.** Son seis. Una biblioteca que las construya se decidirá con la tabla de respuestas, que tendrá filtros.
- **Las migraciones son ficheros SQL numerados**, y las ejecuta el servidor al arrancar, con un bloqueo por si arrancan dos. Descartado: una biblioteca,
  para hacer lo mismo que cuarenta líneas.
- **El registro guarda de un error su tipo, su código, su mensaje y dónde ocurrió, y nada más.** PostgreSQL añade a los suyos parte de los datos que no ha
  podido guardar, y pueden ser respuestas (RNF-05).
- **El número se queda en el historial del navegador**, y no en la dirección. Se puede recargar la página, y un enlace compartido no lo lleva.

## Risks / Trade-offs

- [Muchas personas detrás de otro proxy parecen una] → el proxy de entrada lee la dirección que le pasa el de la universidad. Con ese proxy en otra máquina con
  dirección pública no se puede saber si es de fiar, así que todas comparten el límite.
- [Quien ataca desde muchas redes llega al límite del formulario, y nadie puede responder durante unos minutos] → se prefiere a que se llene el disco. Los
  demás formularios siguen.
- [Las pruebas del servidor necesitan Docker] → se prueba contra el PostgreSQL de verdad, y no contra uno parecido.

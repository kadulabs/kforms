# Diseño

## Context

Desde que un formulario puede pedir la cuenta, `submissions.person_id` dice de quién es cada respuesta que no es anónima.

## Decisions

- **`/sent` es la lista y `/sent/<número>` es un envío.** `sent` pasa a ser una dirección que ningún formulario puede tener.
- **Cada envío se lee con la versión que se respondió,** y con su título, aunque el formulario haya cambiado o esté cerrado.
- **Un envío de otra persona no existe:** se contesta lo mismo que si el número estuviera mal, un 404.
- **La sesión dice si la persona gestiona algún formulario.** Quien sólo responde no ve **Mis formularios**.
- **Las dos páginas van aparte del editor,** para que quien sólo responde no lo descargue.

## Risks / Trade-offs

- [Quien respondió sin entrar, o de forma anónima, no encuentra lo suyo] → la página lo explica.
- [En un ordenador compartido, quien no pulsa «Salir» deja a la vista lo que ha enviado] → ya pasaba con la sesión: dura doce horas, y el nombre está siempre a la vista.

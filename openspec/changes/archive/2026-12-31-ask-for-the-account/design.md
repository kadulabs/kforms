# Diseño

## Context

El servidor ya sabe quién ha entrado, por la sesión, pero sólo lo mira para gestionar formularios. Una respuesta no guarda quién la envía. Lo que se decide de un
formulario sin publicarlo son dos columnas: si está cerrado y si sale en la página de inicio.

## Decisions

- **Los ajustes son columnas de `forms`,** como las dos que ya hay, y no parte de la definición: quién responde, si es anónimo y si es una vez por persona.
- **La respuesta de un formulario con cuenta apunta a la persona,** en `submissions.person_id`. Si es anónimo, o si no pide la cuenta, está vacía.
- **Quién ha respondido se apunta aparte, en `respondents`,** y sólo si el límite es una por persona. No dice cuál es su respuesta ni cuándo la envió. La clave de
  esa tabla impide que dos envíos a la vez cuenten como uno. Al poner el límite, se apuntan quienes ya habían respondido con su nombre.
- **El navegador dice en el envío qué se le ha contado a la persona:** que se guarda su nombre, o que no. Si no coincide con lo que vale ahora, el servidor lo
  rechaza con un 409 y la página lo explica. Así nadie envía con su nombre algo que empezó como anónimo.
- **Sin haber entrado, el servidor no da las preguntas:** da el título y para quién es. Con una por persona, a quien ya ha respondido tampoco se las da.
- **Lo que se escribe a medias se guarda en el navegador por persona,** si el formulario pide la cuenta. En un ordenador compartido, la siguiente no lo ve.
- **La tabla de respuestas tiene dos columnas más, el nombre y el correo,** si alguna respuesta los tiene. Se buscan, se ordenan y se descargan como las demás.

## Risks / Trade-offs

- [En un formulario anónimo de una por persona, quien administra la base de datos sabe quién ha respondido, y por el orden en que se escribió podría deducir qué
  respuesta es de quién] → se dice en la documentación. Quien gestiona el formulario no lo puede ver de ninguna manera.
- [Quien puso el límite de una por persona con el formulario ya abierto y anónimo no sabe quién había respondido] → cuenta desde que se pone, y se dice al marcarlo.
- [Si Keycloak no funciona, un formulario con cuenta no se puede responder si no se había entrado antes] → es lo que se pide. Los demás siguen igual.

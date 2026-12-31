# Diseño

## Context

Las piezas estaban decididas: Keycloak (D9), un grupo que puede crear formularios (D10) y los *tokens* siempre en el servidor. Aquí está cómo se unen.

## Decisions

- **`openid-client` habla con Keycloak.** Es una biblioteca certificada de OpenID Connect, con licencia MIT y dos dependencias del mismo autor.
  Descartado: escribirlo a mano, porque cada comprobación que falta es un agujero.
- **`@fastify/cookie` lee y escribe las *cookies*.** Es la extensión oficial de Fastify, con licencia MIT.
- **La sesión es un número al azar en una *cookie***, y en la base de datos está sólo su resumen. Quien lea la base de datos no puede hacerse pasar por
  nadie. Dura doce horas y no se alarga. En producción, la *cookie* sólo viaja con HTTPS y no la puede poner otro servidor del mismo dominio.
- **De cada persona se guarda su identificador, su nombre y su correo**, y se actualizan cada vez que entra. De sus grupos sólo se guarda si puede crear
  formularios, y con la sesión: si cambia de grupo, se nota la próxima vez que entra.
- **Lo que hace falta para acabar de entrar va en otra *cookie***, que dura diez minutos, y no en la base de datos. Así, quien empieza y no acaba no deja
  nada guardado.
- **Una petición que cambia algo tiene que venir de nuestras páginas.** El navegador dice de dónde viene (`Origin`), y si no coincide se rechaza.
- **Keycloak está en la misma dirección, en `/auth`.** No hace falta otro nombre ni otro certificado. El servidor habla con él por la red interna, y las
  personas ven siempre la dirección pública. Comprobado con Keycloak 26.8.4: la dirección que firma es la pública también cuando se le pregunta por la
  interna.
- **Una imagen propia de Keycloak**, que sólo añade a la oficial su configuración ya preparada. Arranca antes, no tiene que escribir en su disco, y lleva
  el aspecto de la página de entrar. Descartado: la imagen oficial, que se prepara en cada arranque y necesita escribir en sus ficheros.
- **En la página de entrar sólo cambian la hoja de estilos y unos pocos textos.** El HTML es el de Keycloak, así que sus correcciones de seguridad llegan sin
  tocar nada. Usa las mismas variables que la aplicación, y no las hojas de Keycloak, que pesan más de 1 MB.
- **La configuración inicial se importa la primera vez**, y después manda lo que se cambie en Keycloak. Lo que depende de las opciones de la instalación, que
  son el nombre y la dirección, se vuelve a escribir en cada `./kforms start`.
- **Las personas de ejemplo están en otro fichero**, que sólo se importa en una instalación de prueba.
- **La lista de «Mis formularios» se ordena por la última respuesta**: quien entra suele venir a ver lo que ha llegado.

## Risks / Trade-offs

- [Una persona a la que se cierra la cuenta sigue dentro hasta doce horas] → se puede borrar su sesión en la base de datos. Keycloak puede avisar, y se
  añadirá si hace falta.
- [Keycloak necesita unas ocho veces más memoria que todo lo demás] → ya se aceptó en D9. Se le pone un límite de 1 GB.
- [La administración de Keycloak queda en la dirección pública] → su contraseña se genera y es larga. La guía explica cómo cerrarla en el proxy de la
  universidad.

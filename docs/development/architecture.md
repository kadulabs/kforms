# Arquitectura

Cómo está construido Kadu Forms. Detalla la primera etapa, y de las siguientes sólo lo que afecta a algo caro de cambiar después. Qué
tiene que hacer está en los [requisitos](requirements.md), y por qué se eligió cada pieza, en las [decisiones](decisions.md).

> [!NOTE]
> Es el diseño acordado el 30/12/2026, antes de escribir código. Lo que aún no está construido puede cambiar.

## Tecnología

| Parte | Elección | Estado |
|---|---|---|
| Lenguaje | TypeScript 7 en modo estricto, sobre Node.js 26 LTS | En uso |
| Servidor | Fastify 5, con sus extensiones para ficheros, *cookies* y TypeBox | En uso |
| Navegador | React 19, como aplicación del navegador | En uso |
| Base de datos | PostgreSQL 18 | En uso |
| Autenticación | Keycloak 26 | En uso |
| Documentación | [Zensical](https://zensical.org) | En uso |
| Espacio de trabajo y compilación | pnpm workspaces, Vite | En uso |
| Direcciones de las páginas | React Router, en modo *data* | En uso |
| Esquemas de los formularios y de la API | TypeBox | En uso |
| Acceso a la base de datos | `pg`, con las consultas y las migraciones escritas en SQL | En uso |
| Inicio de sesión | `openid-client` | En uso |
| Descargas | `fflate`, que comprime la hoja de cálculo | En uso |
| Leer un documento | `fflate` abre los de Word, y `pdfjs-dist` lee los PDF. Sólo se descargan al elegir uno | En uso |
| Escribir textos con formato | Lexical, que sólo se descarga con el editor | En uso |
| Dibujar fórmulas | Temml, que sólo se descarga si hay alguna | En uso |
| Correo | `nodemailer`. En una instalación de prueba lo recibe Mailpit, y no sale de ella | En uso |
| Leer el buzón de las solicitudes | `imapflow`, y `postal-mime` para entender cada correo. En desarrollo el buzón es de Dovecot | En uso |
| Pruebas | Vitest, y Playwright con axe | En uso |
| Estilo del código | oxlint, Prettier | En uso |
| Proxy de entrada | Caddy | En uso |

La lista de bibliotecas está cerrada: añadir una es una decisión, y no un efecto secundario de una tarea. No se aceptan bibliotecas con
licencia GPL, AGPL o similares, y lo comprueba la integración continua.

## Vista general

```mermaid
flowchart LR
  B[Navegador] --> P[Proxy de entrada]
  P --> S[Servidor de Kadu Forms]
  P --> K[Keycloak]
  S --> D[(PostgreSQL)]
  S -. opcional .-> A[Antivirus]
  K --> D
  S --> M[Servidor de correo de la universidad]
  K --> M
  K -. opcional .-> U[Inicio de sesión de la universidad]
```

- **Servidor de Kadu Forms:** un proceso de Node.js. Sirve la API y la aplicación web ya compilada, y envía los correos pendientes.
- **Keycloak:** identifica a las personas y guarda las contraseñas, y envía el enlace para recuperarlas. Tiene su propia base de datos en el mismo servidor de PostgreSQL.
- **Antivirus:** ClamAV, que mira los ficheros que se adjuntan. En una instalación de prueba no arranca.
- **Proxy de entrada:** HTTPS y una sola dirección pública. Si la universidad ya tiene uno, puede usar el suyo.

Hay una instalación por universidad. Ninguna tabla ni pantalla tiene un campo «universidad».

## Dónde está cada cosa

```text
packages/
  core/      Definición de un formulario, validación, reglas y cálculos
  api/       Esquemas de lo que se pide y se responde, comunes al servidor y al navegador
  server/    Aplicación de Fastify, casos de uso y acceso a la base de datos
  web/       Aplicación de React: responder, editor y respuestas
examples/    Formularios de ejemplo, que se ven en una instalación de prueba
e2e/         Pruebas de Playwright de todo el recorrido
deploy/      La imagen de Keycloak: su configuración inicial, el aspecto de la página de entrar y las personas de ejemplo
kaduforms    El guion que lo instala y lo opera
```

**Quién puede usar a quién.** Lo comprueba una prueba.

1. `core` no depende de nada de lo que lo rodea: ni Fastify, ni React, ni el navegador, ni la red, ni la base de datos. Sólo usa TypeBox, con
   la que describe los formularios.
2. `api` sólo depende de `core`.
3. `server` y `web` dependen de `core` y de `api`, y nunca uno del otro.
4. Dentro de `server`, sólo `http/` importa Fastify. Las rutas llaman a los casos de uso, y estos, a la base de datos.

La regla 1 permite que el mismo código compruebe una respuesta en el navegador y otra vez en el servidor. La 4 permite cambiar de
*framework*.

**TypeScript sin compilar en el servidor.** Node.js [ejecuta los ficheros `.ts` directamente](https://nodejs.org/api/typescript.html), así
que el código evita lo que no puede ejecutar: enumeraciones, decoradores, propiedades en los parámetros del constructor y alias de rutas.
Node.js no comprueba los tipos, así que `tsc --noEmit` forma parte de las comprobaciones.

## La definición de un formulario

Un formulario es un documento JSON, y no un conjunto de tablas: las páginas contienen bloques, y los bloques, preguntas. Cómo se escribe está
en [su formato](form-format.md).

- **Versión del formato.** Cada definición lleva `schemaVersion`. Las antiguas se convierten al leerlas, y lo que pregunta una publicada nunca se
  reescribe.
- **Identificadores estables.** Cada página, bloque, pregunta y opción tiene uno que no cambia nunca. Las respuestas, las reglas y las
  traducciones se refieren a él. El nombre legible que aparece en las fórmulas se puede cambiar sin romper nada (RF-DIS-07).
- **El mismo formato en todas partes.** El editor, la exportación, la importación y la base de datos usan el mismo documento (RF-DIS-06).
- **Idiomas.** Cada definición dice en cuál están sus textos. Las traducciones van aparte, por el sitio de cada texto, y quien no sabe de idiomas no se las
  encuentra.
- **Las respuestas correctas** de un cuestionario van en cada pregunta, en `answerKey` (RF-CUE-01). `asOffered` las quita, y todo lo que se manda a quien responde pasa por ahí. `quiz.test.ts`, en `server`, pide una por una esas
  direcciones y comprueba que en ninguna están ([D59](decisions.md)).
- **La nota** la calcula `scoreOf`, en `core`, con la definición que se respondió, cada vez que hace falta: no se guarda (RF-CUE-02). Cada tipo de pregunta dice en `scoring.share` qué parte de sus puntos da una respuesta, de 0 a 1. `resultOf`
  añade a la definición sólo lo que esa persona puede saber de la correcta (RF-CUE-04, [D60](decisions.md)). La vista previa usa lo mismo, en el navegador.
- **Para practicar** (RF-CUE-05), el navegador pregunta por una sola respuesta, en `POST /api/forms/:slug/checks`. `tryAnswer` devuelve su nota y esa pregunta, con lo que se dice de ella. Si el cuestionario no es para practicar, no contesta
  ([D61](decisions.md)).
- **Lo que corrige una persona** va aparte de lo respondido, en `marks`: los puntos de una pregunta, quién los ha puesto y un comentario (RF-CUE-06). `scoreOf` los recibe y cuentan en lugar de los que tendría sola. Si quien respondió cambia una respuesta,
  lo que se había dicho de ella se borra ([D62](decisions.md)).
- **Corregir por pregunta** lee toda la tabla y la reparte por preguntas, en `corrections.ts`. Una misma pregunta puede haber cambiado de una versión a otra: cada respuesta dice con cuál se corrige. El orden sale de un resumen criptográfico del número del envío
  y de la pregunta. `gistOf`, en `core`, dice qué respuestas se escriben distinto y son la misma ([D65](decisions.md))
- **Dar por buena una respuesta** la añade a las correctas en todas las versiones y en el borrador, en una sola operación (`accepting.ts`). La primera vez, cada versión guarda en `original` cómo se publicó. Comparándolas se sabe qué se ha aceptado después,
  y si se quita todo vuelve a estar vacío ([D66](decisions.md))
- **Volver a corregir** es parte de publicar una versión (RF-CUE-14, `regrading.ts`): en la misma operación, las versiones anteriores reciben la respuesta correcta de la nueva, y `original` guarda la que tenían. `regraded`, en `core`, dice cómo queda cada una:
  con las opciones que tenía entonces y, si no se puede, igual que estaba. Como la nota no se guarda, no hay nada más que rehacer. `POST …/regrading` hace la misma cuenta sin cambiar nada, para decirlo antes ([D72](decisions.md))
- **Publicar una nota** es una marca en cada envío (RF-CUE-07). `releaseOf` dice si quien lo envió ya la conoce, y `knownOf` es el único sitio donde se decide qué se le manda: los puntos y los comentarios de una persona no salen hasta entonces.
  `released_at` apunta la primera vez, y desde ahí ese envío ya no se cambia, aunque la nota se oculte ([D63](decisions.md)).
- **El aviso de que ya está la nota** va en la misma cola que los demás correos, en `reply_emails`, y se apunta en la misma operación que publica. Al enviarlo se vuelve a mirar si la nota sigue publicada, y al ocultarla se borra lo que quedaba por salir.
  Quien no tiene cuenta la lee en `/reply/:code`. El código se crea la primera vez que hace falta (`reply_code`) y no sale nunca en los registros. `readerOf` dice cómo puede leerla cada persona: con su cuenta, con el enlace o de ninguna manera ([D64](decisions.md))
- **En qué está una solicitud** es `state` en cada envío (RF-FLU-01), vacío mientras nadie la toca. `statesOf`, en `core`, dice qué estados hay, a cuáles se puede pasar desde cada uno y cuáles exigen un motivo; lo usan el servidor y el navegador. Cada
  cambio es una fila de `state_changes`, con quién, cuándo y su mensaje, que no se modifica nunca. Quien la mueve dice en qué estado la veía: si ya no está en ése, o se ha cambiado lo que se envió, `moveSubmission` no hace nada y contesta 409 (RF-GES-14). A quien
  la envió no le llegan ni los nombres ni los mensajes que son sólo para la unidad ([D93](decisions.md))
- **Los estados propios de un formulario** están en su definición (RF-FLU-02), y cada uno es como uno de los de siempre. En la base de datos, `state` guarda como cuál es y `own_state`, cuál: lo que busca las que faltan por revisar o las resueltas sigue mirando sólo
  `state`. `everyStateOf` junta los de la versión publicada con los de las anteriores, para que lo que está en uno que se ha quitado se llame como se llamaba. Quien la envió lo lee en el idioma en que respondió ([D100](decisions.md))
- **Lo que se dice de una solicitud** sale de la misma tabla y se lee en la misma página que una nota: `about` dice de qué es cada correo (RF-FLU-04). Si no se guarda de quién es, el código de su enlace se crea al enviarla y va en el recibo. El navegador no lo guarda en el
  historial, como las respuestas ([D94](decisions.md))
- **Pedir que se corrija** es un cambio de estado más, a `correcting`, con lo que se pide (`asked`, por pregunta) y hasta cuándo (RF-GES-19). Mientras dura, quien la envió la abre con las mismas rutas `…/change` que para cambiar lo enviado, por su número o por el
  código de su enlace, y con la versión que respondió. Al enviarla, `correct` guarda en `state_changes.corrected` cada respuesta de antes y de después, y vuelve a `reviewing`. Sus ficheros de antes no se borran mientras
  exista el envío ([D95](decisions.md))
- **Corregir un dato de una solicitud** (RF-GES-22) no es un cambio de estado: cada vez es una fila de `amendments`, con lo de antes, lo de después y por qué. `checkAmended`, de `core`, dice en el navegador y en el servidor qué queda: los ficheros y los textos aceptados son siempre los que había, y sólo
  cuenta lo que no estaba ya mal. Como cambia `changed_at`, quien la está mirando no la resuelve sin haberlo visto. Quien la envió recibe sólo las líneas ya escritas ([D103](decisions.md))
- **Retirar una solicitud** es el único cambio de estado que hace quien la envió sin que se lo pidan (RF-FLU-09). `withdraw` comprueba, con la fila bloqueada, que nadie la ha resuelto, y en la misma operación lo apunta en `state_changes`, borra el correo que
  quedaba por salir y suma uno a lo que dirá el próximo aviso. Si sólo se puede enviar una por persona, quita a esa persona de `respondents`; en todo lo que cuenta quién ha respondido, lo retirado no cuenta ([D97](decisions.md))
- **Las que faltan por revisar en todos los formularios** (RF-GES-01) se buscan en `inbox.ts`, con la misma vista `form_access` que dice quién puede entrar en cada uno. `isToReview` es el único sitio donde se dice, en SQL, qué es estar por revisar. Como la cabecera las cuenta al entrar, tienen su
  propio índice, que sólo guarda las que pueden estarlo: si cambian los estados, hay que cambiarlo también ([D98](decisions.md))
- **Lo que le falta a cada persona** (RF-FAL-12) se busca en `own-missing.ts` con una sola consulta, que también sirve para lo que pone la cabecera. Sólo mira los formularios en los que se encarga de algo: para casi todo el mundo, ninguno ([D122](decisions.md))
- **Las notas internas** son filas de `submission_notes` (RF-GES-15). Sólo salen en la respuesta de quien gestiona (`ManagedSubmission`) y en el `.json`: lo que recibe quien envió algo se construye aparte, en `own-submissions.ts`, y no las lee ([D96](decisions.md))
- **Lo que rellena la unidad** está en `team`, en la definición y fuera de `pages` (RF-VIS-01): todo lo que mira las páginas lo deja fuera sin tener que acordarse, y quien lo necesita usa `everyPage`. `asOffered` lo quita antes de que nada salga hacia quien responde, con sus traducciones. Lo que se
  rellena va en `submissions.team_answers`, aparte de lo respondido, y cada cambio, en `team_changes`. `teamWith` dice qué se ve, con lo que se envió tal como llegó y con la versión que se respondió. `team_revision` evita que dos personas se pisen. Quien respondió recibe sólo las líneas ya
  escritas de las preguntas con `told`, y nunca la pregunta ([D101](decisions.md))
- **Los documentos con los datos puestos** están en `letters`, en la definición (RF-DOC-02). `writeLetter`, en `core`, junta el texto de la última versión con lo que se respondió y devuelve trozos ya escritos: párrafos, listas y tablas. Lo hace el servidor, así que quien respondió recibe lo que se lee y
  nunca lo que hay detrás, ni los que son sólo para la unidad. El navegador sólo los dibuja, en la misma hoja que el formulario en papel. En el editor, cada dato es un nodo de Lexical (`DatumNode`) que se guarda como `{centre}` ([D109](decisions.md)), y lo que sólo sale con una condición es otro que lo rodea (`PassageNode`) y que se guarda como una marca del formato ([D111](decisions.md))
- **Los cambios son operaciones.** El editor cambia la definición con funciones pequeñas de `core` (añadir, mover, cambiar, quitar). Sobre
  ellas se hacen deshacer, rehacer y el guardado automático.

**Los tipos de pregunta** son el primer punto de ampliación. Un tipo es un módulo en `core` (propiedades, comprobaciones, texto para las
descargas y resumen de lo respondido) y otro en `web` (tarjeta del editor, campo y vista de sólo lectura), los dos en un registro. Los tipos que trae
Kadu Forms usan ese mismo registro.

## Los datos

| Tabla | Contenido |
|---|---|
| `users` | Identificador de Keycloak, nombre, correo y grupos, como estaban la última vez que entró. Sin contraseñas |
| `sessions` | Quién ha entrado, hasta cuándo, y si puede crear formularios. De lo que guarda el navegador, sólo su resumen |
| `forms` | Dirección, borrador, su revisión y cuándo se guardó, y versión publicada. También sus ajustes: desde cuándo está cerrado, cuándo se abre y se cierra, lo que lee quien llega tarde, si quien administra lo ha suspendido o cerrado y qué ha dicho, si sale en la página de inicio, si pide la cuenta, si está limitado a una lista, si es anónimo, si admite una respuesta por persona, si se puede cambiar lo enviado, cuántos minutos hay para responder, qué pasa al terminar, el código del enlace con el que se entra a trabajar en él, y qué puede hacer quien no está en su lista |
| `form_addresses` | La dirección de cada formulario, la corta y las que tuvo mientras estaba publicado, que siguen llevando a él |
| `draft_authors` | Quién ha cambiado cada parte del borrador desde la última vez que se publicó |
| `editing_now` | Quién tiene abierto el editor, qué tiene elegido y hasta cuándo se cree. No se escribe en el registro de la base de datos (*unlogged*): si se cae, se pierde, y en unos segundos vuelve a estar |
| `form_versions` | Formulario, número, definición, quién la publicó, cuándo y su nota. Si sólo cambia la ayuda, desde cuál pregunta lo mismo (`help_of`). Después sólo se cambia qué respuestas son correctas, y entonces guarda también cómo se publicó |
| `form_members` | De quién es cada formulario, si es de una persona, quién más lo puede editar, quién ver sus respuestas y quién sólo algunas, cuáles son, y si entró con el enlace |
| `form_invitations` | Lo mismo, para los correos con los que nadie ha entrado todavía |
| `form_groups` | Lo mismo, para todas las personas de un grupo. Un formulario también puede ser de uno |
| `handovers` | A quién se le ha pedido que se quede con un formulario, hasta cuándo, qué podrá hacer después quien lo tenía, y si ha dicho que no o no ha contestado |
| `form_visits` | Quién ha abierto un formulario al que puede entrar toda la universidad, para que lo encuentre en «Mis formularios» |
| `collections` | Las colecciones de cada persona: su nombre, y ese nombre sin mayúsculas ni tildes, para que no se repita |
| `collection_forms` | Qué formularios están en cada colección |
| `sections` | Las partes de la página de inicio: su nombre, para qué es, a quién escribir y si sólo puede poner formularios quien está en su lista |
| `section_addresses` | La dirección de cada sección y las que ha tenido, que siguen llevando a ella |
| `section_allowlist` | Qué personas y grupos pueden poner formularios en cada sección, como `form_allowlist` |
| `reports` | Lo que alguien ha dicho de un formulario que le parece un engaño: por qué, desde cuándo y, si lo ha puesto, su correo |
| `reviews` | Cómo está un formulario del que han avisado: por revisar, suspendido, cerrado o sin nada malo. Y cuándo se decidió |
| `review_actions` | Qué ha hecho con cada formulario quien administra, quién ha sido, cuándo y qué ha dicho a quien lo creó |
| `report_emails` | A quién de los que administran hay que decírselo por correo, y cuándo se le dijo |
| `access_emails` | A quién hay que decirle por correo que puede entrar en un formulario, que se lo quieren pasar, qué le han contestado o que quien administra lo ha suspendido, abierto o cerrado, y a quién se le ha dicho en el último día |
| `mailings` | Lo que se escribe a quienes se invita a un formulario, o a quienes se encargan de lo que falta: quién, el asunto, el mensaje, y si es un recordatorio |
| `invitees` | A quién se ha invitado, el código de su enlace, si ha respondido, sin la fecha ni cuál es su respuesta, si no quiere más correos, y cuándo hay que enviarle el siguiente |
| `not_needed` | Lo que se esperaba y no hace falta: qué opción de qué pregunta, por qué, quién lo dijo y cuándo |
| `in_charge` | Quién se encarga de cada cosa que se espera: su correo, quién lo apuntó y cuándo |
| `asked_emails` | Cuántos correos ha pedido cada persona en el último día, sin a quién |
| `in_charge_emails` | Los recordatorios a cada persona que se encarga de algo: el código de su enlace para no recibir más, si lo ha pedido, cuándo hay que enviarle el siguiente y cuándo salió el último |
| `doubts` | Lo que se pregunta al rellenar un formulario: sobre qué página, bloque o pregunta de qué versión, quién, o su correo si no ha entrado, y lo que quiso enviar de lo que llevaba respondido. También la respuesta, quién la escribió y cómo va su correo |
| `doubt_notices` | A quién se avisa de las dudas de cada formulario, cuándo se preguntó la última de la que se le ha avisado, y cuándo se puede enviar el siguiente |
| `help_opinions` | Cuántas veces ha resuelto la duda la ayuda de cada parte de cada versión, y cuántas no. Ni quién lo ha dicho ni cuándo |
| `form_allowlist` | La lista de cada formulario limitado: correos y nombres de grupos |
| `submissions` | Versión del formulario, número público, respuestas, inicio, envío y último cambio, clave para no duplicar, y la persona, si el formulario pide la cuenta y no es anónimo. Si la ha escrito la unidad, para quién es y quién la escribió |
| `attempts` | Lo que se está respondiendo en un formulario con tiempo máximo: desde cuándo, los minutos que había al empezar y lo escrito. Al enviarse, su fila se borra |
| `files` | Los ficheros que se adjuntan: de qué formulario y de qué respuesta, su nombre, su tamaño y cuándo llegaron. Antes de enviar no tienen respuesta |
| `file_pieces` | Lo que llevan dentro, en trozos de 1 MB |
| `emails` | Los correos que han llegado a la dirección de un formulario o de una solicitud: quién escribe, según él, el asunto y el texto entero. De qué respuesta es cada uno o, si no parecía de una persona, por qué, y a cuál contestaba. El original y lo adjunto están en `files` |
| `submission_messages` | Lo que se escriben quien revisa una solicitud y quien la envió: de cuál es, de quién, cuándo y qué pone. Si llegó en un correo, cuál. Si hay que enviarlo, a dónde, cuándo toca y por qué no salió. Si era otra solicitud, su número |
| `joined_requests` | Las solicitudes que se han juntado con otra: su número, sus códigos, desde qué dirección se escribió, con cuál están ahora, quién las juntó y cuándo |
| `saved_texts` | Lo que la unidad repite al contestar: de qué formulario, su nombre, el texto y quién lo guardó |
| `public_results` | Los resultados publicados de un formulario: de cuándo son, de cuántas respuestas, las preguntas que se ven con sus cantidades, el texto del principio, y si se han retirado |
| `removals` | Quién ha eliminado respuestas o dudas de un formulario, cuándo, cuántas y, si fue una respuesta, su número. Nada de lo que ponía |
| `respondents` | Quién no puede volver a responder un formulario de una respuesta por persona. Sin la fecha, y sin decir cuál es la suya |
| `images` | Las imágenes de los formularios, cada una una sola vez, con su huella y cuándo se supo por última vez que hacía falta |
| `form_documents` | Los documentos que los formularios dan a descargar. Igual que las imágenes, y con cuánto ocupan |
| `logo` | El logotipo de la universidad, su forma y si es para fondo oscuro. Una fila, o ninguna |
| `copies` | Las copias que faltan por enviar a quien ha respondido. Al enviar una, su fila se borra |
| `notices` | A quién se avisa de las respuestas de cada formulario, cuántas han llegado y cuántas veces se ha cambiado alguna desde el último correo, y cuándo se puede enviar el siguiente |

- Las definiciones y las respuestas se guardan como `jsonb`. Lo demás son columnas normales, con sus restricciones.
- Un formulario eliminado sigue en `forms`, con `trashed_at`: ninguna consulta lo encuentra, menos la de la papelera. A los 30 días, el servidor lo borra con todo lo que es suyo, de uno en uno.
- Eliminar una respuesta borra su fila y, con ella, sus ficheros y la copia que faltara por enviar. No queda marcada: no está. Para eliminarlas todas, el navegador dice cuántas ha enseñado, y si hay
  otras el servidor lo rechaza con un 409.
- Lo que hay que avisar se apunta en `notices` y en `copies` en la misma transacción que la respuesta: si falla el servidor de correo, no se pierde ni la
  respuesta ni el aviso.

## Entrar

Sigue el patrón *backend for frontend* que describe la [RFC 10017](https://www.rfc-editor.org/rfc/rfc10017):

1. El servidor envía a la persona a Keycloak (OpenID Connect, código de autorización con PKCE), que está en la misma dirección, en `/auth`.
2. Keycloak comprueba la contraseña, o la pasa al inicio de sesión de la universidad (OpenID Connect, SAML o LDAP).
3. El servidor pregunta a Keycloak por la red interna quién es, crea una sesión de doce horas y pone una *cookie* `HttpOnly`. Los *tokens* no
   llegan nunca al navegador.
4. La persona vuelve a la página que había pedido.

Una petición que cambia algo tiene que venir de una página de la propia instalación: el navegador lo dice en `Origin`.

**Salir** es siempre `leave()`, de `sign-out.ts`, también para cambiar de cuenta. Cierra la sesión, borra lo de esa pestaña, vacía la página y va a la de Keycloak. Apunta además en `localStorage` que alguien ha salido: si el
navegador enseña después una página que tenía guardada entera (`pageshow` con `persisted`), y ese apunte ha cambiado desde que se cargó, la vuelve a cargar ([D138](decisions.md)).

**Quién hace qué.** Keycloak responde a «¿quién es?». Kadu Forms responde a «¿qué puede hacer?»: los permisos sobre los formularios y las
respuestas están en su propia base de datos.

**Quién entra en un formulario (RF-ADM-06 y RF-DIS-31).** Quien lo creó, y las personas y los grupos que añade, para editarlo o para ver sus respuestas. La vista `form_access` reúne lo que puede hacer cada
persona por todos los caminos, y vale el que más le deja: es lo único que miran las consultas ([D49](decisions.md)). A una persona se la añade por su correo, y sólo vale un correo que Keycloak dé por
comprobado: si no, bastaría con escribir el de otra persona en la propia cuenta.

**Quién ve sólo algunas respuestas (RF-GES-16).** Lo que le toca es una pregunta y unas opciones, en la columna `part` de `form_members`, `form_invitations` y `form_groups`. No se apunta de quién es cada respuesta: se mira al
leerlas, así que vale también para las que ya estaban y para las que cambian. Está todo en `parts.ts`, y en SQL lo decide la función `is_in_parts`. Una ruta que puede usar quien ve sólo algunas dice `access: 'partial'`
y pasa `partsOf(request)` a lo que lee. Si en la dirección va el número de una respuesta, `access.ts` comprueba antes que le toca, y si no, contesta que no existe. Una prueba tiene la lista de las rutas que no llevan
ese número: al añadir una, falla hasta que alguien comprueba que sólo enseña lo que toca ([D99](decisions.md)).

**Quién ve sólo el resumen (RF-PAN-08)** tiene el papel `summary`, el que menos puede. Sólo cinco rutas dicen `access: 'summary'`, y hay una prueba con la lista. El resumen se calcula igual para todo el mundo, y `onlyTogether`, en `together.ts`, le quita los textos y lo que han respondido menos de `fewest` personas ([D142](decisions.md)). En `form_access`, las partes de quien tiene sólo este papel son una lista vacía, que no es lo mismo que nada: si una consulta se olvidara de mirar el papel, no encontraría ninguna respuesta.

También se entra con un enlace, `/join/<código>`: al abrirlo, y después de entrar con la cuenta, esa persona queda en la lista como si alguien la hubiera añadido. Anularlo es borrar el código, y no toca la lista. El código no se escribe
en los registros. Y si está abierto a toda la universidad (`forms.everyone_role`), puede cualquiera que entre, pero no está en la lista: `form_visits` apunta quién lo ha abierto, sólo para que le salga en «Mis formularios» ([D50](decisions.md)).

**Pasar un formulario (RF-DIS-32).** Un formulario es siempre de una persona o de un grupo, y sólo de uno: lo dice la vista `form_owners`. Mientras no se acepta sólo hay una fila en `handovers`, y al aceptarlo cambian los permisos en
una transacción. Nada más se mueve, porque lo demás depende del formulario y no de quién lo tiene. El plazo termina con el día de la universidad, y una tarea apunta los que han caducado para escribir a quien lo pidió
([D51](decisions.md)).

**Denuncias (RF-ADM-10).** Avisar no pide cuenta, y la página para hacerlo no enseña ni el aspecto ni el contacto del formulario, que pueden ser parte del engaño ([D57](decisions.md)). El navegador inventa una clave por formulario
y día: si alguien vuelve a avisar con la misma, lo último sustituye a lo anterior. Quién administra lo dice `ADMINISTRATORS`, con los correos: se mira en cada petición, y sólo vale el correo que Keycloak dé por comprobado. Sus rutas,
en `/api/reports`, piden `administrator`, y de las respuestas sólo dicen cuántas hay. Al decidir, el navegador dice cuántas denuncias había leído, y si hay otras el servidor lo rechaza con un 409.
También dice cómo estaba el formulario, por si otra persona ya ha decidido.

**Suspender (RF-ADM-10).** Es una fecha en `forms`, aparte de lo que decide quien lo creó: al volver a abrirlo no hay nada que recordar ([D58](decisions.md)). El estado de un formulario sale de una sola expresión, así que todo lo que
mira si está abierto (enviar, la página de inicio, las invitaciones, los resultados y la plantilla) se para sin hacer nada más. Las rutas que enseñan respuestas llevan `readsSubmissions`, y las que eliminan o pasan un formulario,
`needsRelease`: el mismo gancho que mira quién puede entrar las rechaza. Una ruta nueva que lea respuestas tiene que llevarlo. Lo que se responde con tiempo máximo no se cierra mientras el formulario está suspendido: espera, y se envía
al volver a abrirlo.

**Colecciones (RF-DIS-36). Son de una persona, y no cambian lo que puede hacer nadie ([D56](decisions.md)). Que un formulario esté en una colección se guarda aunque quien la hizo ya no pueda entrar en él o esté en la papelera: la lista
no lo dice, y si vuelve, vuelve a su sitio. Al poner o quitar varios, el servidor contesta sólo con lo que de verdad ha cambiado, y «Deshacer» es pedir lo contrario de eso.

**Quién puede crear formularios (RF-ADM-05).** Una opción dice el grupo cuyos miembros pueden crearlos. El grupo llega del inicio de sesión
de la universidad, a través de Keycloak. Si no se configura, puede cualquiera que entre.

**Si Keycloak no funciona,** nadie puede entrar, pero los formularios se siguen respondiendo. Los que piden la cuenta, por quien ya había entrado.

Kadu Forms sólo habla OpenID Connect. Conectar el directorio de una universidad es configurar Keycloak, y no programar.

## Editar un formulario

1. El navegador pide el borrador, que sólo puede leer quien puede editar el formulario.
2. Cada cambio es una función de `core` que recibe un formulario y devuelve otro. Se guardan los dos, y con eso se deshace y se rehace. Lo que
   se escribe seguido en un campo es un solo cambio.
3. Un segundo después del último cambio, el navegador envía el formulario entero, con la revisión de la que partía.
4. El servidor lo lee como leería un fichero de fuera, y lo guarda si esa revisión es la última. Si no lo es, lo rechaza con un 409: el navegador pide
   lo que hay, lo junta con lo suyo y vuelve a enviarlo.

Mientras se edita, un formulario puede estar a medias: una pregunta sin texto se guarda. Lo que le falta se comprueba al publicar.

**Varias personas a la vez (RF-DIS-31).** El servidor no junta nada: sólo guarda, y sólo sobre lo último ([D52](decisions.md)).

1. Cada navegador pregunta cada dos segundos si hay algo nuevo, y cada cuatro si no hay nadie más (`use-company.ts`). En la misma petición dice qué tiene elegido quien edita, y recibe quién más está y dónde. Quien deja de preguntar desaparece a los quince segundos.
2. Si hay una revisión nueva, `merge`, en `core`, compara lo que hay en la ventana y lo que hay en el servidor con lo último que tenían los dos. Lo hace campo por campo, por identificador. Sólo es un choque un mismo texto cambiado de dos maneras.
3. `saver.ts` guarda, junta y sabe qué queda por decidir. De un texto en choque, al servidor le llega el de la otra persona hasta que se elige.
4. Sin conexión, lo que falta por enviar se queda en `localStorage`, con la revisión de la que partía, y se junta igual al volver (`unsaved.ts`).
5. Al guardar, el servidor compara con lo que había y apunta en `draft_authors` quién ha cambiado cada parte. Se vacía al publicar.

**Las piezas de la página son las de verdad.** El editor enseña cada pregunta con el mismo componente que usa quien responde, sin dejar que se
use, y pone encima un botón que la elige. Así no hay dos aspectos que mantener iguales.

**Las plantillas (RF-DIS-04)** están en `packages/web/src/templates`. Cada una es la definición de un formulario, como la que se descarga, y `index.ts` dice en qué orden salen y para qué son. El navegador las descarga con las páginas
de quien gestiona, y al usar una se crea un formulario como cualquier otro: después no queda nada que lo una a la plantilla. Lo que queda entre corchetes lo busca `blanks.ts`, en `core`.

**Importar un documento (RF-DIS-05)** está en `packages/web/src/document`, y todo pasa en el navegador: al servidor sólo llega el formulario, como cualquier otro que se crea ([D48](decisions.md)).

1. `read-document.ts` mira qué es por cómo empieza el fichero, y no por su nombre. `word.ts` lee los de Word, que son varios ficheros XML comprimidos. `pdf.ts` saca de un PDF dónde está cada letra, en un *worker* para que la página siga
   respondiendo, y `layout.ts` ve en ellas las líneas, los párrafos, los títulos y las tablas.
2. De los dos sale lo mismo: líneas y tablas (`line.ts`). Un hueco para escribir es siempre `____`, y un cuadro, siempre `☐`.
3. `understand.ts` decide qué es una pregunta y qué va con ella, y `kinds.ts`, de qué tipo es. Son reglas, con las palabras de `words.ts`. Lo que no está claro lleva su motivo (`Doubt`).
4. La persona lo revisa en `review-page.tsx`, y `toForm` lo convierte en un formulario.

Una regla nueva va con su prueba en `understand.test.ts`, donde cada documento se escribe como texto.

**Traer un documento como uno de los que escribe el formulario (RF-DOC-06)** usa los dos primeros pasos, y cambia los otros dos. `readLetter` lo lee con el aspecto de cada trozo, que va dentro de la línea con unos signos que no se escriben nunca (`runsIn`, en `line.ts`), y con el nombre de los campos que se rellenan en Word.
`letter.ts` lo escribe como un texto con formato, y `gaps.ts` encuentra los huecos y dice qué dato va en cada uno, o ninguno si no está claro ([D112](decisions.md)). Lo revisa quien lo trae, ya en el editor, donde `room.ts` dice qué es un hueco. Sus pruebas están en `letter-document.test.ts`.

## Probar y publicar

1. La vista previa es la página de rellenar, dentro de un marco y con el borrador. Enviar no llega al servidor: el número lo inventa el navegador.
   Por eso el servidor deja que sus páginas vayan en un marco, pero sólo en uno suyo (`frame-ancestors 'self'`). Las que se ponen en otra web son [otras](#compartir).
2. `core` dice qué impide responder el formulario, y en qué parte está. Compara también el borrador con lo publicado, por identificador, para decir
   qué cambia.
3. El navegador envía el borrador que ha enseñado, y eso es lo que se publica, aunque alguien haya seguido cambiándolo. Si entre medias se ha publicado otra versión, el servidor lo rechaza con un 409.
4. El servidor lo comprueba otra vez con el mismo código de `core`, y guarda una versión nueva. Lo que pregunta no cambia nunca. Cuál es la respuesta correcta, sí
   ([D66](decisions.md)).

**Las versiones anteriores (RF-DIS-29)** se leen de diez en diez, cada una con su definición entera: lo que cambió lo dice el navegador, con el mismo código que la página de publicar.
Recuperar una es guardar el borrador con lo que decía, como si alguien lo hubiera escrito, así que no hay nada suyo en el servidor. Deshacer un cambio de la ayuda es publicar la de antes: el servidor sólo lo admite si esos textos siguen diciendo
lo mismo que en esa versión ([D127](decisions.md)).

**Los ajustes no se publican.** Quién puede responder, si sale en la página de inicio y si está cerrado son columnas de `forms`, y no parte de la definición
([D24](decisions.md)).

**Las secciones (RF-DIS-13)** son de la instalación, y por eso sus rutas piden `administrator`. En `forms` sólo está en cuál sale cada uno, y se vacía al quitarlo de la página de inicio. Quién puede ponerlo ahí se comprueba al
elegirla, no cada vez que se enseña: a quien se quita de la lista no se le quita lo que ya había puesto ([D134](decisions.md)).

**Cerrar no es despublicar.** Un formulario cerrado conserva su versión y su dirección. El servidor da su título y su contacto, pero no sus
preguntas, y contesta con un 410 a quien envía una respuesta. Si esa respuesta ya había llegado, contesta con su número.

**Nada abre ni cierra un formulario a su hora.** Su estado se calcula en cada petición con sus dos fechas y el reloj de la base de datos, también dentro de la
consulta que guarda una respuesta. Una tarea que lo hiciera a su hora podría no estar en marcha en ese momento.

## Compartir

Está en `packages/web/src/share`, y lo que ve quien responde, en `packages/web/src/fill`.

**La dirección corta (RF-COM-01)** es una fila más de `form_addresses`, y `forms.short` dice cuál es. Se crea sólo si se pide, al azar, y no cambia nunca. Lleva a la dirección del formulario, como las que
tuvo antes.

**El código QR (RF-COM-02)** lo dibuja el navegador, con `lean-qr` ([D40](decisions.md)). Lleva siempre a la dirección larga, para que sea el mismo antes y después de pedir la corta.

**Dentro de otra web (RF-COM-03).** Sólo las páginas que empiezan por `/embed/` se dejan poner en el marco de otra (`frame-ancestors *`). Son las de responder, sin sesión y sin enlaces a las
demás: una página donde alguien ha entrado, en un marco ajeno, permitiría que la otra web le hiciera pulsar algo que no ve. Si el formulario pide la cuenta, sólo hay un enlace que lo abre en otra pestaña
([D42](decisions.md)).

**Un enlace con respuestas (RF-COM-06)** las lleva detrás de `#`, y su formato está en `prefill.ts`, en `core`. El navegador las guarda mientras dure la pestaña, porque para entrar con la cuenta hay que salir de
la página y volver. Las lee con las comprobaciones de siempre, y lo que no vale para el formulario de ahora se descarta ([D41](decisions.md)).

**Lo que descarga cada persona (RF-POR-11)** sale de `readOwn`, que lee lo mismo que la página de cada envío, y no de la tabla que ve quien gestiona: así no puede llevar nada que no sea para ella. `downloads/own.ts` lo reparte en hojas con las mismas piezas que las descargas de un formulario, y los títulos están en `core`, en los cinco idiomas ([D108](decisions.md)).

**Repetir un envío (RF-POR-09)** usa el mismo camino. La página que enseña el envío ya tiene las respuestas: las deja en la pestaña y va a la del formulario, que empieza con ellas. `again` dice si se puede enviar otro y con qué nombre guarda el navegador lo que está a medias, para preguntar antes de perderlo ([D107](decisions.md)).

**Invitar por correo (RF-COM-04 y 05).** El enlace de cada persona es la dirección del formulario con su código detrás, como `?i=8KQ4-TM2P-XW3D`. El navegador lo guarda mientras dure la pestaña y lo quita
de la dirección, para que quien la copie no reparta el suyo. Al enviar, el código va con la respuesta, y en la misma transacción se apunta que esa persona ha respondido. Si el formulario pide la cuenta, también se la
reconoce por su correo. Lo que se apunta no lleva a la respuesta, ni la respuesta a quien la envió ([D44](decisions.md)).

Con respuestas anónimas, `invitees.ts` no da a la página nada que diga quién falta: ni a quién se ha recordado, ni qué recordatorios han fallado, ni cuántos hay que enviar. Cuántas han respondido sube de tres en tres ([D136](decisions.md)).

**El máximo de correos al día** está en `asked_emails`, y no en lo que los ha pedido: `takeEmails` lo mira y lo apunta en la misma transacción, con la fila de la persona bloqueada. Lo usa todo lo que escribe a quien no lo ha pedido: las invitaciones, los avisos de lo que se reparte, los recordatorios y, con otra cuenta, decir a alguien que puede entrar en un formulario ([D137](decisions.md)).

**Compartirlo como plantilla (RF-DIS-33).** `forms.template_code` es un código que no se puede adivinar, y la página está en `/template/<código>`. Anularlo es borrarlo, así que uno anulado y uno que nunca ha existido se contestan
igual. El servidor sólo enseña lo que está publicado: la copia la hace el navegador, y se crea como cualquier otro formulario ([D47](decisions.md)). El código no se escribe en los registros.

**Imprimirlo en blanco (RF-DIS-30)** está en `packages/web/src/paper`. Es la versión publicada, con todas sus preguntas a la vez y sin nada que se pueda pulsar. `paper.ts`, en `core`, dice con números de
pregunta lo que en la pantalla pasa solo: de qué depende cada parte y dónde se sigue al terminar una página. Lo que pone al pie de cada hoja no se puede escribir en la página, así que va en dos variables que leen
los estilos.

**Presentarlo (RF-COM-07)** está en `packages/web/src/present`. Usa los mismos resultados que el resumen, que se vuelven a pedir cada dos segundos y medio, o más despacio si el servidor tarda en
darlos: no hay ninguna conexión que se quede abierta, y si se pierde una petición la siguiente lo arregla. Qué pregunta se ve está en la dirección, así que al recargar se sigue en ella. Lo que la sala no debería
leer se decide en `present-page.tsx` y en `questions.ts` ([D43](decisions.md)).

**Publicar los resultados (RF-PAN-13 y 14).** Lo que se puede decir a cualquiera lo decide `safe-summary.ts`, en `core`, a partir del mismo resumen que ve quien creó el formulario ([D46](decisions.md)). Al publicar se
guarda en `public_results` una foto: las preguntas elegidas como estaban, y sus cantidades con lo que no se dice ya quitado. La página pública sólo lee esa foto, así que no tiene de dónde sacar otra cosa. Si se cambia qué se
ve y han llegado menos de tres respuestas desde la foto, la nueva se hace con las de entonces.

De un cuestionario, la foto lleva además lo que decide `safe-quiz.ts` ([D71](decisions.md)): el reparto de las notas y cuántas personas aciertan cada pregunta. Cuál es la correcta sólo va en el formulario que recibe la página pública si se ha
elegido, y sin el resto de su clave.

Los gráficos son los del resumen, que saben dibujar una cantidad que no se dice. Las páginas están en `packages/web/src/results`, y hay otra debajo de `/embed/` para otras webs. Ninguna la guardan los buscadores
(`X-Robots-Tag`).

## Rellenar y enviar

1. El navegador pide la versión publicada. El servidor quita lo que la persona no debe ver.
2. `core` comprueba cada respuesta en el navegador, y el borrador se guarda allí.
3. El navegador envía las respuestas, con la versión del formulario y una clave para no duplicar.
4. El servidor vuelve a comprobarlo todo con el mismo código de `core`, contra esa versión (RNF-03).
5. En una sola transacción guarda la respuesta, le da su número y apunta los avisos pendientes. Si se repite la petición, devuelve el mismo
   número (RF-CUM-18).

**Si el formulario cambia mientras alguien lo rellena,** la respuesta se acepta contra la versión que abrió, siempre que el formulario siga
aceptando respuestas.

**Si el formulario pide la cuenta (RF-CUM-03),** el servidor no da sus preguntas a quien no ha entrado, y contesta con un 401 a lo que envíe. Lo que está
a medias se guarda en el navegador con el identificador de la persona, para que en un ordenador compartido nadie vea lo de otra. Lo que se lleva de un envío a otro (`copies` y `begunAfter`, en
`fill/kept.ts`) está sólo en esa pestaña, y también apunta de quién es.

**Si está limitado a una lista,** se compara con el correo de la persona, si Keycloak lo da por comprobado, y con sus grupos. Se hace al abrirlo y dentro de la
consulta que guarda la respuesta, así que quitar a alguien vale al momento. Kadu Forms no pregunta a Keycloak por los grupos: guarda los que llegan cada vez
que alguien entra.

**Condiciones y saltos (RF-LOG-03, 05, 06 y 09).** `seenWith`, en `core`, recibe el formulario y lo respondido, y devuelve el formulario que ve esa persona. Sólo eso se
comprueba, se revisa, se guarda y va en la copia por correo, así que lo demás no sabe nada de condiciones. `routeOf` dice por qué páginas va mientras responde, y hasta dónde se sabe.
Cada tipo de pregunta declara con `outcomes` las respuestas de las que se puede depender, y con `kind`, si las suyas van una detrás de otra y se les puede poner un límite. Mientras no se sabe una respuesta, una condición es
cierta, falsa o no se sabe: con «o» basta una cierta, y con «y», una falsa.

**Obligatoria según otra respuesta (RF-LOG-02).** Es la misma condición, y también la resuelve `seenWith`: en el formulario que devuelve, esa pregunta tiene `required` o no lo tiene.

**Avisos (RF-LOG-08).** Un aviso es un bloque como los demás, que aparece con su condición. Si no deja seguir, `checkPage` y `checkAnswers` lo devuelven como un problema del bloque, y con eso basta: el navegador no pasa de página y el servidor no lo admite.

**Opciones según otra respuesta (RF-LOG-10).** `seenWith` devuelve cada pregunta sólo con las opciones que se pueden elegir. Todo lo demás, del navegador al servidor, trabaja con esa pregunta y no sabe que había otras: lo que ya no se ofrece no es una de sus opciones, y no se admite.

**Cálculos (RF-CAL-01 a 06).** `core/src/calculation` tiene el lenguaje de las fórmulas, en tres partes: `parse.ts` las convierte en un árbol, `functions.ts` es la tabla de lo que pueden hacer, con lo que toma y lo que da cada función, y `calculate.ts` recorre el árbol. Antes de que nadie responda ya se sabe de qué tipo es cada trozo, y con eso se avisa de lo que está mal. El resultado lo pone `seenWith`, de la primera pregunta a la última, así que puede haber condiciones, límites y otros cálculos que dependan de él; y como una fórmula sólo ve las preguntas de antes, no hay círculos. `checkAnswer` toma ese resultado y no lo que llega.

**Si es sólo una propuesta (RF-CAL-04),** `checkAnswer` toma lo que llega y, si no hay nada, el resultado. Lo calculado no se guarda: `proposalOf` lo da otra vez, con la versión que se respondió y `onDay` en el día del envío. Así lo enseñan la página de una respuesta y la columna «Calculado» de las descargas. Mientras alguien responde, lo que no ha tocado no está entre lo escrito, y por eso sigue cambiando con lo demás ([D85](decisions.md)).

El editor no guarda los nombres de las preguntas, que cambian: `edit/formula-names.ts` pasa cada trozo de una forma a la otra, y deja como está lo que está a medias.

**Un límite que depende de otra respuesta (RF-LOG-07).** También lo pone `seenWith`: en el formulario que devuelve, cada `min` y cada `max` son ya un valor, el de esa persona. Lo que
comprueba una respuesta sólo conoce límites fijos, y nada de lo demás ha tenido que cambiar.

Los que dependen del día, y el `today()` de las fórmulas, los pone antes `onDay`, también en `core`, con la fecha que es en `TIME_ZONE`. Sólo se usa al responder y al comprobar lo que llega: en cualquier otro sitio ese límite
no está, así que lo que se envió bien sigue bien cuando se lee un mes después. En el servidor, `checkToday` da por bueno también el día de hace una hora, para quien empezó antes de medianoche; con tiempo
máximo, el día en que empezó; y al cambiar algo enviado, sólo el día en que se envió.

**Preguntas y opciones en orden aleatorio (RF-CUM-14 y RF-CAM-04).** Las ordena el navegador, con una función de `core` que da siempre el mismo orden con la misma semilla. La semilla se
guarda en el navegador hasta que se envía, y no llega al servidor. Con tiempo máximo es el identificador de lo que se ha empezado, para que en otro navegador el orden
sea el mismo.

**Ayudas de lectura (RF-CUM-15).** Están en `packages/web/src/reading`. Lo elegido se guarda en el navegador y se pone en clases de `<html>`, sólo en las páginas de
quien responde: de ahí salen el tamaño de la letra y los colores, que son las mismas variables con otros valores. Para escuchar se usa `speechSynthesis`, y sólo las voces
que el navegador marca como locales ([D28](decisions.md)).

**Ficheros (RF-ADJ-01, 04 y 05).** Un fichero llega antes que la respuesta, él solo:

1. El navegador comprueba el tipo y el tamaño, y lo sube en cuanto se elige. El servidor vuelve a comprobarlo con el mismo código de `core`, y mira si esa persona puede responder.
2. Según llega, cada trozo se escribe en la base de datos y se envía al antivirus. En la memoria no hay nunca un fichero entero. Si algo falla, o si tiene un virus, no queda nada.
3. El navegador recibe un identificador que no se puede adivinar. Quien lo tiene puede ponerlo en su respuesta o borrar el fichero, pero no leerlo. En los registros sale tapado.
4. En las respuestas va ese identificador, con el nombre. Al enviar, en la misma transacción, el fichero pasa a ser de esa respuesta, y su tipo y su tamaño se comprueban otra
   vez con los de la pregunta. Uno que ya es de otra respuesta, o de otro formulario, no vale.
5. Los que no son de ninguna respuesta se borran a los siete días.

Se descargan con las mismas comprobaciones que la respuesta en la que están, y siempre como algo que guardar (`Content-Disposition: attachment`): el navegador no abre nunca, con la
dirección de la universidad, lo que ha mandado un desconocido.

**Imágenes (RF-DIS-17 y RF-CAM-04).** Una definición dice qué imagen es, con la huella de su contenido (SHA-256), y el contenido está aparte ([D31](decisions.md)):

1. El navegador de quien edita la reduce, y vuelve a escribir las fotos, con lo que pierden los datos ocultos que llevan. Después la sube, y el servidor contesta con su huella y su tamaño.
2. El servidor sólo admite JPG, PNG y WebP, de 5 MB como máximo, y lo sabe por su contenido. Un dibujo SVG puede llevar programas dentro, y no se admite.
3. Su dirección es `/api/images/` y la huella. Lo que hay en ella no cambia nunca, así que el navegador no la vuelve a pedir. La puede ver cualquiera que la tenga, como el propio formulario.
4. Las que no están en ningún borrador ni en ninguna versión publicada se borran a los siete días: hasta entonces se puede deshacer.

La definición que se descarga sí las lleva dentro. Al cargarla, el navegador las sube una a una y crea el formulario al final. Al crear o guardar uno, el servidor comprueba que tiene todas las suyas.

**Documentos para descargar (RF-ADJ-03).** Son como las imágenes: la definición dice la huella, y el contenido está aparte, en `form_documents` ([D106](decisions.md)). Cambian tres cosas:

1. Pasan por el antivirus antes de guardarse, como los que se adjuntan al responder. En producción sin antivirus no se pueden subir, y el editor no ofrece hacerlo.
2. Su dirección lleva la huella y el nombre del fichero, `/api/documents/…/modelo.docx`. Cualquiera puede escribir otro nombre en ella, así que el servidor no entrega nada con el nombre de un programa.
3. Van siempre como algo que guardar (`Content-Disposition: attachment`) y sin decir de qué tipo son: el navegador no los abre nunca con la dirección de la universidad.

`missingIn`, en `kept.ts`, mira antes de guardar un formulario que estén todas sus imágenes y todos sus documentos, y `removeUnused` borra los que no están en ninguno.

**Vídeos (RF-DIS-17).** Están en otras webs, y la definición sólo dice su dirección ([D32](decisions.md)). `videoSourceOf`, en `core`, decide cómo se ve cada uno: con el reproductor de YouTube o de Vimeo dentro
de un marco, con el del navegador, o en otra pestaña. Antes de que se pulse no se pide nada a nadie, tampoco una portada. La política de seguridad de la página (`Content-Security-Policy`) sólo deja poner marcos
de esas dos webs, y el marco va con `sandbox`. Al reproductor se le dice en qué web está, porque YouTube no funciona sin ese dato, pero no en qué página.

**El aspecto de cada formulario (RF-DIS-19).** Es parte de su definición, y un tema son sólo dos valores: el color y el fondo ([D36](decisions.md)).

1. `useAppliedLook` pone en `<html>` la clase del tema, y la quita al salir del formulario. Un color propio se escribe en la variable `--brand` con la API de estilos, que la
   política de seguridad de la página permite.
2. `tokens.css` calcula lo demás, igual que con el color de la universidad: así cualquiera tiene contraste.
3. Los fondos del tema no se aplican si quien responde ha elegido otro en las ayudas de lectura.

En el editor, el centro es la página de la vista previa dentro de un marco. El editor le manda con `postMessage` lo que se va escribiendo, sólo dentro de la misma web, y por eso
se ve al momento, sin esperar a que se guarde.

**Idiomas (RF-DIS-21).** Las traducciones van en la definición ([D37](decisions.md)):

1. El servidor sólo envía los idiomas que se ofrecen. `translated`, en `core`, cambia los textos y devuelve un formulario como cualquier otro, así que el resto de la página no sabe de idiomas.
2. El idioma lo elige el navegador: el que se eligió la última vez, que se guarda allí, o el primero de los suyos que tenga el formulario. Con `?lang=en` lo dice el enlace.
3. El componente `InLanguage` pone el idioma y el sentido de la escritura en `<html>`. Lo que no está traducido lleva su propio `lang`, para que un lector de pantalla cambie de voz.
4. Con la respuesta va el idioma en que se leía. Se guarda en su fila, y en él se escriben la copia por correo y la página donde se vuelve a leer.
5. La página de inicio, «Mis envíos» y los avisos de error no son de un formulario. `InPages` los lee como si fueran uno, con los idiomas de `LANGUAGES` ([D90](decisions.md)).

En el editor, cada traducción guarda lo que decía entonces el original. Si ahora dice otra cosa, el texto sale como antiguo, con las diferencias (`diffOf`, en `core`). Al duplicar una pregunta van con
ella sus traducciones, y al eliminarla se quitan.

Los mismos identificadores sirven para todos los idiomas: por eso una opción elegida en inglés cae en la misma columna que una elegida en castellano.

**Una respuesta por persona (RF-CUM-05).** Lo primero que hace el envío es apuntar a la persona en `respondents`, donde sólo cabe una vez en cada formulario.
Si ya estaba, la respuesta no se guarda. Dos envíos a la vez esperan ahí, y sólo pasa uno.

**Lo anónimo (RF-CUM-06).** El navegador envía con la respuesta lo que ha dicho a la persona, si se guarda su nombre o no. Si había dicho que no y ya no es
así, el servidor lo rechaza con un 409, y ella decide. Lo que no se puede evitar es que quien tenga acceso a la base de datos compare en qué orden se han
escrito las dos tablas: está dicho en [la guía](../guide/settings.md#respuestas-anónimas).

**Mis envíos (RF-POR-02, RF-POR-08).** Son las filas de `submissions` que tienen el identificador de la persona. Cada consulta lo lleva, y no hay ninguna que
busque sólo por el número: el de otra persona y uno que no existe dan el mismo 404. Lo anónimo no tiene identificador, así que no puede salir.

**Cambiar un envío (RF-CUM-21).** El navegador recibe la versión publicada ahora y lo que se había respondido, y al terminar lo envía todo. El servidor lo comprueba
igual que una respuesta nueva, lo escribe encima ([D26](decisions.md)) y anota la fecha en `changed_at`. Las condiciones se miran dentro de la consulta que lo guarda.
Si llega lo mismo que ya había, no cambia nada: por eso se puede repetir después de un fallo de conexión.

**Tiempo máximo (RF-CUM-09).** Es el único caso en que lo que está a medias sale del navegador ([D27](decisions.md)):

1. El servidor no da las preguntas hasta que alguien empieza. Entonces crea una fila en `attempts`, con un identificador que no se adivina.
2. El navegador envía lo escrito cada dos segundos, si ha cambiado, y al salir de la página. El servidor contesta con los segundos que quedan.
3. El final no está escrito en ningún sitio: se calcula en cada consulta, con los minutos que había al empezar, y es antes si el formulario se cierra.
4. Al llegar a cero, el navegador envía lo que hay. Se guarda lo que vale, aunque falten preguntas obligatorias. Si nadie lo envía, lo hace el propio servidor
   medio minuto después, con lo último que tenía; también al arrancar, si estaba parado.

El identificador pasa a ser la clave para no duplicar, así que pedirlo dos veces da el mismo número. Quien ha empezado con su nombre puede seguir en otro
navegador. Si es anónimo, en la fila no pone de quién es, y sólo puede seguir el navegador que tiene el identificador; por eso no se escribe en los registros.
Si además es de una respuesta por persona, se apunta en `respondents` al empezar: al enviar sería tarde.

**Abusos (RF-CUM-26).** Hay un límite de envíos de cada persona que ha entrado con su cuenta, y de cada red para las demás; otro a cada formulario, al que sólo le cuenta lo que se guarda, y otro de lo que ocupan los ficheros, las imágenes y los documentos que
se suben, en diez minutos y en un día. Se cuentan en memoria (`limits.ts`, y `whoAsks` en `http/access.ts` dice a quién). Son altos, porque un campus entero puede salir a Internet con una sola dirección. Sin servicios de terceros, y sin guardar desde dónde se envía. Por qué no hay un campo
oculto ni un tiempo mínimo, en [la propuesta](https://github.com/kadulabs/kforms/tree/main/openspec/changes/archive/2026-12-31-send-a-form).

## Ver las respuestas

1. El servidor comprueba en cada petición que la persona puede ver ese formulario. Si no puede, o si no existe, contesta lo mismo.
2. Lee todas las respuestas del formulario, cada una con la versión que se respondió.
3. Busca, ordena y devuelve cincuenta, convertidas en textos con el código de `core`. Con 20 000 respuestas tarda 0,3 s.

**Con miles de respuestas,** lo que hay de cada una en otras tablas (notas, puntos, cambios de estado, correcciones) se pide junto, con `ofAll` de `kept-apart.ts`. Con una subconsulta por respuesta se tardaba diez veces más; `ofThis`, que hace eso, es para cuando sólo
se lee una o unas pocas. Lo que se lee en cada columna se escribe sólo si alguien lo va a leer o busca en ello. `scripts/speed.ts` mide cuánto tarda cada página.

Una descarga hace lo mismo y lo devuelve todo. La hoja de cálculo es la más lenta: con 20 000, 0,9 s. Qué columnas lleva lo dice `sheet.ts`, y cada formato es un módulo de `server/src/downloads` que las escribe a su manera.

Para [rellenar lo de la unidad desde una hoja](../guide/submissions.md#en-muchas-a-la-vez) el camino es el contrario. El navegador lee el `.xlsx` (`web/src/sheet`) y envía cada número con sus casillas; `readSheetRow`, en `core`, las convierte en respuestas, y se comprueban como si alguien las hubiera escrito en la página. El servidor contesta qué cambiaría, con una huella. Para guardar se repite la petición con ella: si ya no es la misma, no se guarda nada. Con 10 000 filas, leer la hoja tarda 0,8 s; ver qué cambia, 0,4 s, y guardarlo, 0,7 s.

Lo que se [reparte a cada persona](../guide/delivering.md) usa esa misma página y la misma huella. Cada fila acaba siendo un envío normal, con `submissions.delivered_to`, el correo de quien lo recibe, y `delivered_by`, quien lo escribió. Si esa persona ya ha entrado alguna vez con ese correo, y está comprobado, el envío es suyo (`person_id`) desde el principio; si no, pasa a serlo cuando entra. Por eso «Mis envíos», los documentos y las descargas no tienen nada especial. El formulario está en el estado `delivered`, que no es `open`, y eso basta para que nadie pueda enviar nada ([D114](decisions.md)). Con 20 000 filas y doce columnas, comprobarlas tarda unos 3 s, y cada 200 se deja paso a las demás peticiones.

El aviso a cada persona va en `reply_emails`, la misma cola que los de una nota o una solicitud, y se apunta en la misma transacción que la fila. Quien no ha entrado nunca recibe un `reply_code`, el código que abre ese envío sin cuenta. Cuándo se pidió, quién, cuándo salió o por qué no está en el propio envío (`notice_*`), porque la cola se vacía ([D115](decisions.md)).

**Otro formulario después (RF-DIS-14 y RF-POR-14)** está en `next_forms`: qué formulario, en qué estados y con qué empieza cada pregunta ([D132](decisions.md)). `offerNext`, en `next-forms.ts`, mira qué se puede responder después de un envío y devuelve las respuestas con las que empieza, que saca `bringAnswers`, en `core`. Van en el resguardo y en la página de ese envío, y nunca en la dirección ni en el historial. El navegador las guarda como las de una copia, y además `draft-after`, que dice de cuál viene mientras dure el borrador. Al enviar va en `after` la clave del primero, y la misma sentencia que guarda el envío comprueba que se pueden unir antes de escribir `submissions.after_id`. Si no, se guarda igual, sin unir. Al eliminar el primero, el segundo se queda.

El `.zip` con los ficheros es distinto, porque puede ocupar gigabytes: se envía según se lee de la base de datos, trozo a trozo. No se comprime, así que se sabe cuánto va a ocupar antes de
empezar, y el navegador enseña cuánto falta. Si uno se borra a medias, la descarga se corta en vez de dar un fichero roto.

**El resumen** también se calcula cada vez que se pide, con todas las respuestas: 0,1 s con 10 000, y 0,5 s con 50 000. Cada tipo de pregunta dice en `core` cómo se resumen las suyas, y devuelve
sólo cantidades; `web` tiene un gráfico para cada forma de resumirlas. Las preguntas se reconocen por su identificador, así que cambiar un texto no las separa. Si cambia lo que se mide, como
los niveles de una valoración, se cuentan aparte.

**El de un cuestionario** añade lo que sale de `summarize-quiz.ts`, en `core`: el reparto de las notas terminadas y los aciertos de cada pregunta ([D68](decisions.md)). Las notas se calculan ahí mismo, con la versión que respondió
cada persona y los puntos puestos a mano, como en la tabla; con 10 000 respuestas son 0,2 s más. Cuál es la correcta va con el formulario que recibe quien gestiona, y los gráficos sólo la señalan si se lo pide quien los usa.

**Cómo va un formulario (RF-PAN-03)** sale de `progress.ts`: los días en que llegaron y, si son solicitudes, sus estados y lo que se tarda, que se lee de `state_changes` ([D130](decisions.md)). Los días son los de `TIME_ZONE`, y los laborables los cuenta `workingDaysBetween`, en `core`.

**Contar sólo algunas (RF-PAN-06).** Lo que se pide va en la dirección, `?from=2027-01-01&only=faculty.law.arts`, y la web lo pasa tal cual al servidor ([D131](decisions.md)). `lookAt`, en `results.ts`, decide cuáles cuentan con `missesOf`, de `core`, que usa los mismos `outcomes` con los que se escriben las condiciones. Para cada pregunta que se pide se vuelve a contar sin ella. Apenas se nota: con 10 000 respuestas, 0,01 s más.

**Comparar lo que dice cada grupo (RF-PAN-05).** La pregunta va también en la dirección, en `by` ([D141](decisions.md)). `groupsBy`, de `core/src/compare-groups.ts`, hace con sus respuestas un conjunto de envíos por grupo, y `compareGroups` cuenta con ellos las de cada pregunta. Los conjuntos se hacen una vez, con todos los envíos, y valen igual para los gráficos, las notas, los estados y los días. Lo que sale va en `compared`, al lado del resumen de siempre, que sigue ahí: el navegador enseña uno o el otro.

**Qué se ve primero (RF-PAN-07).** Los gráficos que alguien ha elegido están en `forms.summary_layout` ([D143](decisions.md)). `readLayout` quita los que ya no tienen sentido con la versión publicada, y el resumen los devuelve en `layout`, cada uno con lo que dice cada grupo si se compara según su propia pregunta. Los demás datos van igual que siempre, en la misma respuesta: enseñarlo entero o no lo decide el navegador, con `?show=all` en la dirección. Si alguien elige además una pregunta en «Comparar según», manda ésa en todos.

Los gráficos son tablas de HTML con una barra SVG en cada fila, sin ninguna biblioteca: con un lector de pantalla son una tabla, y se imprimen. Sus tonos salen del color de la universidad, de claro a
oscuro, y el número siempre está escrito.

La búsqueda, el orden y la página van en la dirección, detrás de `?`, que es la parte que no se escribe en los registros.

## Enviar correos

1. Cada pocos segundos, el servidor busca avisos pendientes. Aparta uno escribiendo su próxima hora, y sólo entonces habla con el servidor de
   correo, sin tener nada bloqueado en la base de datos.
2. Si sale, el siguiente a esa persona sobre ese formulario espera un cuarto de hora. Lo que llega mientras tanto va junto.
3. Si no sale, la hora que se escribió es la del siguiente intento: un minuto, dos, cuatro, hasta un día.

Las copias a quien responde, y el correo a quien se añade a un formulario, siguen el mismo camino, de una en una y sin esperar el cuarto de hora. Si en cuatro días no ha salido, ya no se
intenta más. Un fallo en los avisos no detiene las copias, ni al revés.

**Las invitaciones** se buscan cada cinco segundos, y salen también de una en una. Mientras el formulario está cerrado, esperan. Hay dos clases de fallo:

- **De una dirección,** como un buzón que no existe. Se apunta por qué y se sigue con la siguiente. Si puede ser pasajero, se vuelve a intentar durante cuatro días.
- **Del servidor de correo,** que no contesta o ha llegado a su límite. No se culpa a ninguna dirección: todas esperan un minuto y se prueba con una.

Cada una lleva `List-Unsubscribe`, con el que los programas de correo ponen su propio botón para no recibir más ([RFC 8058](https://www.rfc-editor.org/rfc/rfc8058)). Los que otro servidor devuelve más tarde van al
buzón de `EMAIL_FROM`, que Kadu Forms no lee.

**Los recordatorios a quien se encarga de lo que falta** van igual. `reminders.ts` mira qué falta justo antes de enviar cada uno, y si ya ha llegado todo no lo envía.

**La respuesta a una duda** está en su misma fila de `doubts`, con cuándo hay que enviarla: `doubt-emails.ts` las busca como las demás. Lleva lo que alguien ha escrito en un formulario, porque quien preguntó sin cuenta no
tiene otro sitio donde leerlo ([D124](decisions.md)).

**Los mensajes sobre una solicitud** van igual, en `submission_messages`, y los envía `message-emails.ts`. También llevan el texto ([D146](decisions.md)).

**El aviso de que hay dudas nuevas** va como el de las respuestas, pero no lleva una cuenta aparte: `doubt-notices.ts` mira cada vez cuáles se han preguntado después de la última que se dijo y siguen sin responder.

Si el servidor se para entre enviar un correo y apuntarlo, ese correo se repite. Nunca se pierde uno. En los registros queda el código del
fallo, y no la dirección de la persona.

## Recibir solicitudes por correo

`mailbox.ts` mantiene abierta una conexión IMAP con el buzón de la instalación ([D144](decisions.md)), y el servidor de correo avisa en cuanto llega algo. Si se corta, se vuelve a abrir, esperando cada vez más, hasta cinco minutos. Con cada correo:

1. `read-email.ts` lo entiende sin saber nada de formularios: quién escribe, a quién, el texto sin citas ni firma, los ficheros y si es de una persona o de un programa, por lo que dicen sus cabeceras ([RFC 3834](https://www.rfc-editor.org/rfc/rfc3834)).
2. `by-email.ts` busca de qué formulario es por lo que va detrás del signo más, entre las direcciones a las que se envió o se reenvió. Las que tuvo antes el formulario también valen.
3. Los ficheros pasan por el antivirus y se guardan, con el correo original. Después, en una sola transacción, se crean la respuesta, su fila en `emails` y el aviso a quien escribió, que va en `reply_emails` como los demás.
4. Sólo entonces el correo pasa a otra carpeta del buzón. Si algo falla antes, sigue en la bandeja de entrada y se vuelve a leer. Si falla justo entre los dos pasos, su `Message-ID` ya está en `emails`, y no se guarda dos veces.

Lo que no parece de una persona se guarda en `emails` sin respuesta, con el motivo, y se borra a los 30 días. Nunca se contesta: dos programas que se responden no acabarían. Por lo mismo, de una dirección sólo se admiten 20 en una hora.

A un correo no se le exige lo que falta ni se rechaza entero porque una respuesta no valga: esa pregunta queda sin responder, y todo lo que decía está en el correo. Que una respuesta llegó así lo dice `submissions.emailed_from`, que no es una cuenta y nadie ha comprobado: no da permiso para nada. En los registros no sale ni la dirección ni el asunto.

**Lo que se contesta a una solicitud** vuelve a ella ([D146](decisions.md)). `submissions.email_code` es lo que va detrás del signo más en la dirección de respuesta, `solicitudes+re.<código>@…`. Ningún formulario puede tener un punto en la suya, así que no se confunden. Se crea al recibir una por correo o al escribir el primer mensaje, y no abre nada: el que deja leer la solicitud es `reply_code`. Si alguien contesta desde su programa a la dirección del formulario, `findContinued` busca en `In-Reply-To` y `References` el correo del que salió la solicitud, y sólo vale si es de la misma dirección.

Con cualquiera de las dos, `receiveEmail` guarda el correo igual que los demás, y en lugar de un envío crea un mensaje en `submission_messages`. `conversation.ts` lo apunta en `submissions.unanswered_since`, de donde salen «Por revisar» y la marca de la tabla, y lo suma en el aviso de `notices`. Lo que ha escrito un programa se queda en `emails`, con `answers_to`, por si alguien lo quiere añadir.

**Juntar dos solicitudes** ([D147](decisions.md)) es convertir el correo de una en un mensaje de la otra. `joining.ts` pasa de una a otra los mensajes, las notas, los correos y los ficheros, apunta la primera en `joined_requests` y la borra, todo en una transacción. Con esa fila, su número se sigue encontrando al buscar, lo que se conteste a sus correos llega a la otra, y su enlace antiguo contesta 410 y dice dónde está.

Quien escribe dice cuál es el último mensaje que ha leído. Si hay otro, no se envía y se contesta 409, como al cambiar de estado.

## La API

- Cada ruta declara lo que recibe y lo que devuelve. Fastify rechaza cualquier otra cosa y
  [quita de la respuesta lo que no se ha declarado](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/).
- La definición de un formulario se manda como está guardada, sin repasarla: ya se comprobó al guardarla. Con el esquema de todos los tipos de pregunta, la primera respuesta de cada ruta tardaba un segundo.
- Cada ruta declara quién puede usarla: cualquiera, quien puede responder el formulario, quien ha entrado, quien puede ver sus respuestas, quien lo puede editar o quien lo creó. Si a una le falta, el
  servidor no arranca.
- La descripción OpenAPI sale de los mismos esquemas. De momento la API es interna y puede cambiar sin aviso.

## El aspecto de la universidad

Los estilos calculan todos los colores a partir de uno, `--brand`, con el contraste que pide WCAG 2.2 AA. El servidor escribe `/brand/style.css` con
el color y el logotipo de la instalación, y la enlazan la aplicación y la página de entrar, que es de Keycloak y está en la misma dirección. Así, ni
la aplicación ni el tema de Keycloak se compilan para cada universidad.

El logotipo puede ser un SVG, que puede llevar programas dentro. Se sirve con una política que no deja ejecutar nada.

## Los textos de la interfaz

Van en ficheros de mensajes, nunca dentro de los componentes. Los de quien edita y gestiona están sólo en castellano, en `messages.ts`. Los de quien responde están en cinco
idiomas:

| Dónde | Qué dice |
|---|---|
| `web/src/words` | Los botones y los mensajes de la página. El navegador sólo descarga los de su idioma |
| `web/src/results/words` | Los gráficos, y la página de los resultados publicados |
| `web/src/paper/words` | El formulario en papel: qué hay que marcar, y a qué pregunta se pasa |
| `core/src/words` | Lo que está mal en una respuesta, y qué ficheros se admiten |
| `server/src/copy-words.ts` | La copia por correo |
| `server/src/invitation-words.ts` | Las invitaciones y los recordatorios |
| `server/src/doubt-words.ts` | La respuesta a una duda |

En cada sitio, `es` dice qué textos hay, y a los demás idiomas TypeScript no les deja olvidarse de ninguno. Para añadir uno se escribe en todos, y se pone en `wordLanguages`, en `core`. Los meses, los
días y las listas los escribe el navegador, menos en euskera y en gallego: Chrome no los trae, y los nombres están en su fichero.

## La instalación

- **Un guion**, `./kaduforms`, lo instala, lo arranca, lo copia, lo restaura y lo actualiza. Sólo necesita Docker, y trae el fichero de Compose
  de su versión.
- **Un fichero de opciones**, `.env`, que escribe la instalación: dirección pública, nombre y color de la universidad, servidor de
  correo y quién puede crear formularios. Los secretos se generan, y son distintos en cada instalación.
- **Una copia de seguridad** es un solo fichero, con las opciones, la versión y un volcado de cada base de datos. Al recuperarla, los datos se cargan
  en dos bases de datos nuevas, que cambian su nombre con las que había en una sola transacción: si algo falla, no se ha tocado nada.
- **La versión la lleva escrita el guion.** Para actualizar se cambia el guion, que guarda una copia antes de seguir.
- **De prueba o de producción.** Es la primera pregunta. La de prueba tiene personas y formularios de ejemplo, sólo escucha en la propia
  máquina y se queda con los correos en vez de enviarlos. Nunca se convierte en una de producción.
- **Las migraciones de la base de datos** se ejecutan al arrancar el servidor, en una sola instancia a la vez. Cada una funciona con la
  versión anterior del servidor, que sigue unos momentos durante la actualización.
- **La configuración inicial de Keycloak** se [importa la primera vez](https://www.keycloak.org/server/importExport), y después manda lo que se
  cambie en él. Sólo se vuelve a escribir lo que depende de las opciones, como el nombre de la universidad.

## Las pruebas

| Nivel | Qué cubre |
|---|---|
| `core` | Cada tipo de pregunta y cada comprobación, sin navegador ni base de datos |
| `server` | Las rutas y los permisos, contra un PostgreSQL real, cada fichero con su propia base de datos |
| `e2e` | El [recorrido](requirements.md#el-recorrido), también sólo con el teclado y con el tamaño de un móvil, con comprobaciones automáticas de accesibilidad |
| Instalación de prueba | El guion de principio a fin, y el recorrido entero sobre las imágenes que se publican |
| Instalación de producción | Meter datos, guardar una copia, recuperarla, actualizar, volver atrás y llevarla a otro sitio, sin perder nada |

## El orden de trabajo

Cada paso termina en algo que se puede usar. Responder va antes que el editor, porque el editor es la pieza más grande y necesita un formato
de definición que ya funcione.

| Versión | Resultado |
|---|---|
| 0.1 Esqueleto | Un comando lo arranca todo y enseña una página. Se comprueban tipos, pruebas, dependencias entre partes y licencias |
| 0.2 Definición y comprobaciones | `core` describe y comprueba un formulario con los primeros tipos de pregunta |
| 0.3 Rellenar y enviar | Un formulario cargado de un fichero se abre, se rellena y se envía sin tener cuenta |
| 0.4 Entrar y respuestas | Quien lo creó entra, ve las respuestas en una tabla, abre una y las descarga |
| 0.5 Editor | Los formularios se crean y se cambian en el navegador, con guardado automático y deshacer |
| 0.6 Publicar | Comprobación, vista previa, versiones, duplicar, importar, exportar y cerrar |
| 0.7 Acabado | Correo, identidad de la universidad, límites contra abusos, prueba de actualización y guía de instalación |

Cada una se publica cuando lo dice la persona responsable. Así, instalar y actualizar se practican desde el principio, y no sólo al final. La
1.0 es la primera etapa completa.

## Glosario

La interfaz está en castellano y el código, en inglés. Estas son las parejas.

| Castellano | Código |
|---|---|
| Formulario, página, bloque, pregunta | `form`, `page`, `block`, `question` |
| Dirección | `slug` |
| Borrador, versión | `draft`, `version` |
| Envío, respuesta | `submission`, `answer` |
| Resguardo | `receipt` |
| Ajustes, pedir la cuenta, limitado, anónimo, una por persona | `settings`, `needsAccount`, `isLimited`, `isAnonymous`, `isOnce` |
| Quién puede responder, en la lista | `allowlist`, `allowed` |
| Invitación, recordatorio, a quién se invita | `invitation`, `reminder`, `invitee` |
| Duda, sobre qué es | `doubt`, `part` |
| Buzón, correo recibido, descartado, quien escribe | `inbox`, `email`, `discarded`, `sender` |
| Lo que se espera, quién se encarga, lo que no hace falta | `expected`, `inCharge`, `notNeeded` |
| Quien responde, diseñador, gestor | `respondent`, `designer`, `manager` |

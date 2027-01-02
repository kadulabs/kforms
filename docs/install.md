# Instalar Kadu Forms

> [!NOTE]
> Todavía no hay una versión publicada. Mientras tanto, se instala [desde el código](#desde-el-código).

Una instalación es para una sola universidad, y se queda en sus propios servidores.

## Qué hace falta

- Una máquina con Linux, con un procesador de Intel, de AMD o ARM de 64 bits, y [Docker](https://docs.docker.com/engine/install/) con Compose. No hay que instalar nada más.
- Unos 2 GB de memoria y 2,2 GB de disco, más las respuestas y los ficheros que se adjunten. Es lo medido hoy. Casi la mitad de la memoria es del
  [antivirus](#los-ficheros-que-se-adjuntan), que se puede quitar, y casi todo el resto, de Keycloak, el servicio de las cuentas. Para probarlo basta con 1 GB.
- La máquina en hora. Los plazos de los formularios y la fecha de cada respuesta salen de su reloj: `timedatectl` dice si está sincronizado.

## Probarlo

En un directorio vacío, con el fichero `kaduforms`:

```bash
./kaduforms install DEPLOYMENT=trial
```

Tarda uno o dos minutos la primera vez, y al terminar dice la dirección, que es <http://localhost:8080>, y con qué usuario entrar. Ahí hay unos formularios de
ejemplo para rellenar. Para ver el otro lado, el de quien los gestiona, entra en «Mis formularios» como una de estas personas:

| Usuario | Contraseña | Quién es |
|---|---|---|
| `ines` | `ines` | Puede crear formularios, y los de ejemplo son suyos |
| `marcos` | `marcos` | No puede crearlos |
| `lorena` | `lorena` | Tampoco, pero [revisa las denuncias](guide/reports.md) y lleva [las secciones](guide/sections.md) |

Una instalación de prueba no envía correos: los que enviaría se leen en <http://localhost:8080/mail/>.

Si ese puerto está ocupado, elige otro:

```bash
./kaduforms install DEPLOYMENT=trial PUBLIC_URL=http://localhost:9000
```

Una instalación de prueba sólo se ve desde la propia máquina y **no se puede convertir en una de producción**. Para quitarla sin dejar
rastro:

```bash
./kaduforms uninstall --data
```

### Desde el código

Para tener lo último sin esperar a una versión, hace falta además Git. Construye las imágenes en la máquina, que tarda unos minutos, y pon el
guion en un directorio vacío:

```bash
git clone https://github.com/kadulabs/kforms.git kaduforms
kaduforms/scripts/images.sh
mkdir forms && cp kaduforms/kaduforms forms/ && cd forms
```

Desde ahí, todo es igual que con una versión publicada.

## En producción

Hace falta un nombre, como `forms.example.org`, que lleve a la máquina. Sin opciones, el guion pregunta lo que necesita:

```bash
./kaduforms install
```

Con opciones no pregunta nada, para que lo pueda ejecutar otro programa:

```bash
./kaduforms install DEPLOYMENT=production \
  INSTITUTION_NAME="Universidad de Ejemplo" \
  PUBLIC_URL=https://forms.example.org
```

Al terminar dice dónde se añaden [las cuentas](accounts.md), que es lo siguiente: todavía no hay ninguna, así que nadie puede entrar.

### El certificado

- **Con Let's Encrypt.** Es lo que hace si no se le dice otra cosa. Los puertos 80 y 443 de la máquina tienen que estar libres y verse
  desde Internet.
- **Con el proxy que ya tiene la universidad.** Añade `HTTPS=external`. Kadu Forms escucha sin certificado en `127.0.0.1:8080`, y el
  proxy le pasa las peticiones, con la dirección de quien las hace en `X-Forwarded-For`. No hace falta que añada cabeceras de seguridad. Si pone `X-Frame-Options` en todo lo que sirve, quítala aquí: con ella, un formulario no se puede
  [poner dentro de otra web](guide/sharing.md#dentro-de-otra-web).

Si ese proxy está en otra máquina, di dónde escucha Kadu Forms y cuál es la dirección IP del proxy. Si son varios, sepáralas con comas:

```bash
./kaduforms start HTTPS=external LISTEN=192.0.2.5:8080 PROXY_ADDRESS=192.0.2.7
```

Sólo se le cree a él cuando dice desde dónde viene cada petición. De eso dependen los límites de envíos: con una dirección equivocada, toda la universidad contaría como una sola persona. Entre las dos máquinas las
respuestas van sin cifrar, así que tienen que estar en una red de confianza, y el cortafuegos sólo tiene que dejar llegar al proxy.

> [!WARNING]
> El certificado de Let's Encrypt todavía no se ha probado con una dirección pública. Sólo se ha comprobado su configuración.

### El color y el logotipo

Con ellos, quien abre un formulario reconoce que es de su universidad. Se ven en todas las páginas, también en la de entrar.

```bash
./kaduforms start INSTITUTION_COLOR=#7b1e3a
./kaduforms logo logotipo.svg
```

![El formulario de una universidad que ha puesto su escudo y su color, un granate](images/brand.png)

**El color** es el de los botones, los enlaces y lo que está elegido. Vale cualquiera: donde un color claro no se leería, Kadu Forms usa un tono más
oscuro.

**El logotipo** es un fichero SVG o PNG de hasta 500 kB. Mejor SVG, que se ve bien en cualquier tamaño, y con el fondo transparente. De su forma
depende cómo se enseña:

| Forma | Qué se ve |
|---|---|
| Apaisado: al menos dos veces y media más ancho que alto | Sólo el logotipo, así que tiene que llevar escrito el nombre |
| Cualquier otra, como un escudo | El logotipo y el nombre de la universidad |

- Si es blanco o muy claro, pon el que esté hecho para fondo oscuro: `./kaduforms logo logotipo-blanco.svg --dark`. Se ve sobre una placa oscura.
- Para cambiarlo, repite el comando con otro fichero. Para quitarlo, `./kaduforms logo --none`. Se nota al recargar la página.
- Se guarda con los datos. El fichero no hace falta después.

Quien crea un formulario puede darle [otros colores, imágenes y un logotipo suyo](guide/editor.md#darle-un-aspecto-propio). El de la universidad, o su nombre, sigue
estando arriba en todos.

### Las páginas de la universidad

Al pie de todas las páginas puede haber enlaces a las tres que una universidad ya suele tener en su web:

```bash
./kaduforms start PRIVACY_URL=https://www.example.org/proteccion-de-datos \
  ACCESSIBILITY_URL=https://www.example.org/accesibilidad \
  LEGAL_NOTICE_URL=https://www.example.org/aviso-legal
```

| Opción | Qué tiene que haber en esa página |
|---|---|
| `PRIVACY_URL` | Quién responde de los datos, cómo se escribe a su delegado o delegada de protección de datos y cómo se pide verlos, corregirlos o eliminarlos |
| `ACCESSIBILITY_URL` | La declaración de accesibilidad, que las universidades públicas [están obligadas a publicar](https://www.boe.es/buscar/act.php?id=BOE-A-2018-12699) |
| `LEGAL_NOTICE_URL` | El aviso legal |

La de protección de datos se enlaza también al empezar cada formulario, junto a [para qué son sus datos y cuánto tiempo se guardan](guide/editor.md#si-pide-datos-de-una-persona). Eso lo escribe quien lo crea, porque cambia de uno a otro. Lo común se escribe
una vez, en esa página.

Se abren en otra pestaña, para no perder lo que se está respondiendo. La que no digas no sale.

### El correo

Kadu Forms avisa por correo de las respuestas y las dudas nuevas, y envía a quien responde una copia de la suya, si el formulario lo pide. También se lo dice a la persona con la que se [comparte un formulario](guide/people.md), y envía las invitaciones de quien
crea un formulario, sus recordatorios, y los avisos de que ya está la nota de un cuestionario o de que hay novedades en una solicitud, y las respuestas a [las dudas](guide/doubts.md). Keycloak envía el enlace para
recuperar la contraseña. Los dos usan el servidor de correo de la universidad:

```bash
./kaduforms start EMAIL_SERVER=smtp.example.org:587 EMAIL_FROM=formularios@example.org
```

Si el servidor pide usuario y contraseña, escríbelos en `EMAIL_USER` y `EMAIL_PASSWORD`, dentro del fichero `.env`. En la orden también
funcionan, pero la contraseña se quedaría en el historial de la terminal.

Después, comprueba que sale:

```bash
./kaduforms try-email nombre@example.org
```

Si no se puede enviar, dice por qué y qué opción hay que mirar.

| Puerto | Cómo va el correo hasta el servidor |
|---|---|
| 587 | Cifrado. Si el servidor no puede, no se envía |
| 465 | Cifrado desde el principio |
| Otro, como el 25 | Con contraseña, cifrado siempre. Sin ella, Kadu Forms lo cifra si el servidor puede, y Keycloak no lo cifra |

**Las invitaciones, y los avisos de que ya está la nota, pueden ser cientos en un rato.** Antes de poner esto en marcha, cuéntaselo a quien lleva el correo de la universidad:

- **Que el servidor pueda enviar en nombre de `EMAIL_FROM`,** con el SPF y el DKIM de ese dominio. Si no, muchas irán a la carpeta del correo no deseado.
- **Que alguien lea ese buzón,** o que sea uno que ya se atiende: ahí llegan los correos que otro servidor devuelve más tarde. Las respuestas de las personas le llegan a quien las invitó, si su correo
  está comprobado.
- **Que no haya un límite por minuto demasiado bajo.** Se envían de uno en uno. Si el servidor deja de aceptarlos, se espera y se vuelve a probar, y no se pierde ninguno.

Cada persona puede escribir a 2000 en un día, entre todos sus formularios: para invitarlas a responder, para avisarles de lo que ha [añadido para ellas](guide/delivering.md) o para [recordarles lo que falta](guide/missing.md#recordárselo). Se cambia con `INVITATIONS_PER_DAY`. Cuenta cada vez que lo pide: eliminar un formulario, o quitar a alguien y volver a invitarlo, no devuelve ninguno. Los recordatorios a quien ya estaba invitado no cuentan, ni los avisos de una nota.

Sin servidor de correo todo lo demás funciona. Quien gestiona un formulario ve que ahí no se envían avisos ni se puede invitar, quien responde un cuestionario sin cuenta no puede leer la nota que se publica después, las dudas sólo las puede preguntar quien entra con la suya, y quien olvida su contraseña tiene
que pedir otra a quien administra las cuentas.

### Recibir solicitudes por correo

Es opcional. Si la instalación tiene un buzón, quien prepara [una solicitud](guide/requests.md#recibirlas-también-por-correo) puede elegir que le lleguen también por correo: cada mensaje es una solicitud más, y se revisa con las demás. Con él, además, quien envió una solicitud de cualquier formulario puede
[contestar a los correos](guide/requests.md#cuando-contesta) que recibe sobre ella. Hace falta que ya funcione [el envío de correos](#el-correo), porque a quien escribe se le contesta con su número.

Pide a quien lleva el correo de la universidad un buzón que cumpla tres cosas:

- **Que sea sólo para esto,** como `solicitudes@example.org`. Kadu Forms saca de la bandeja de entrada todo lo que llega.
- **Que reciba también lo que se envía a su dirección con un signo más:** `solicitudes+ayudas@example.org` es la del formulario `ayudas`, y cada solicitud tiene otra para lo que se conteste. Así basta con un buzón para todos. En Exchange Online
  [funciona sin hacer nada](https://learn.microsoft.com/en-us/exchange/recipients-in-exchange-online/plus-addressing-in-exchange-online), y en Postfix es la opción `recipient_delimiter`.
- **Que se pueda leer con IMAP** desde la máquina donde está Kadu Forms. Siempre es ella la que se conecta: no hay que abrir ningún puerto.

Escribe en el fichero `.env` el servidor, la dirección y la contraseña, entre comillas simples:

```bash
INBOX_SERVER=imap.example.org:993
INBOX_ADDRESS=solicitudes@example.org
INBOX_PASSWORD='…'
```

Después arranca con esas opciones y comprueba que entra. Si no puede, dice por qué y qué opción hay que mirar:

```bash
./kaduforms start
./kaduforms try-inbox
```

Por el puerto 993 la conexión va cifrada desde el principio. Por otro, como el 143, empieza sin cifrar, y si el servidor no puede cifrarla no se envía la contraseña.

**Qué hace con cada correo.** Lo lee en cuanto llega, lo guarda con las respuestas del formulario y lo pasa a una de estas dos carpetas del buzón. Si no puede guardarlo, lo deja en la bandeja de entrada y lo vuelve a intentar.

| Carpeta | Qué hay |
|---|---|
| «Kadu Forms - Recibidos» | Los que ya están en su formulario o en su solicitud |
| «Kadu Forms - Sin formulario» | Los que no se sabe de cuál son, porque la dirección está mal escrita o ese formulario ya no recibe correos. Mírala de vez en cuando: a quien escribió no se le ha contestado |

Lo que hay en esas dos carpetas se borra a los 30 días. Hasta entonces sirve por si hay que [recuperar una copia](#recuperar-una-copia): lo que llegó después de hacerla sigue ahí, y basta con devolverlo a la bandeja de entrada. También quiere decir que, al
[eliminar una respuesta](#lo-que-se-ha-eliminado), su correo sigue en el buzón hasta 30 días.

> [!IMPORTANT]
> Nadie comprueba que quien escribe sea quien dice. Los ficheros pasan por [el antivirus](#los-ficheros-que-se-adjuntan), y quien abre la solicitud lee si traían algún programa. El correo no deseado lo tiene que filtrar antes el servidor de la universidad.

#### Con Microsoft 365

No deja leer un buzón con usuario y contraseña, sino con una aplicación registrada. Lo prepara quien administra Microsoft 365, como explica
[su documentación](https://learn.microsoft.com/en-us/exchange/client-developer/legacy-protocols/how-to-authenticate-an-imap-pop-smtp-application-by-using-oauth):

1. En Microsoft Entra, registra una aplicación y crea para ella un secreto.
2. Dale el permiso de aplicación `IMAP.AccessAsApp`, que está en «Office 365 Exchange Online», y el consentimiento de administrador.
3. En la consola de Exchange Online, da de alta la aplicación y dale acceso a ese buzón, y a ningún otro. El identificador de objeto es el que sale en «Aplicaciones empresariales», y no el de «Registros de aplicaciones»:

   ```powershell
   New-ServicePrincipal -AppId <aplicación> -ObjectId <objeto>
   Add-MailboxPermission -Identity solicitudes@example.org -User <objeto> -AccessRights FullAccess
   ```

4. En el fichero `.env`, deja vacía `INBOX_PASSWORD` y escribe lo demás:

   ```bash
   INBOX_SERVER=outlook.office365.com:993
   INBOX_ADDRESS=solicitudes@example.org
   INBOX_TOKEN_URL=https://login.microsoftonline.com/<universidad>/oauth2/v2.0/token
   INBOX_CLIENT_ID=<aplicación>
   INBOX_CLIENT_SECRET='…'
   ```

El secreto caduca. Apunta cuándo: ese día dejan de llegar solicitudes, y `./kaduforms logs` y `./kaduforms try-inbox` lo dicen. Cuando se cambia, llegan todas las que estaban esperando.

#### Con Google Workspace

No sirve la contraseña de la cuenta. Puede servir una [contraseña de aplicación](https://support.google.com/accounts/answer/185833), si quien administra Google Workspace deja usarlas. Ese buzón necesita la verificación en dos pasos.

> [!NOTE]
> Se ha probado con un servidor de correo propio, y todavía no con un buzón de Microsoft 365 ni de Google. Si lo usas con alguno, [cuéntanos](https://github.com/kadulabs/kforms/issues) cómo ha ido.

### Quién revisa las denuncias

Cualquiera que entre puede hacer un formulario que se parezca a los de la universidad, también quien haya robado una cuenta. Por eso, al pie de cada uno puede poner **¿Parece un engaño?**, para que quien lo
recibe avise. Hace falta decir quién va a leer esos avisos:

```bash
./kaduforms start ADMINISTRATORS=ana@example.org,seguridad@example.org \
  CONTACT_EMAIL=formularios@example.org
```

- **`ADMINISTRATORS`** son los correos de esas personas, separados por comas y sin espacios. Les llega un correo cuando alguien avisa. Para [ver las denuncias](guide/reports.md) entran con su cuenta, que tiene que tener
  ese mismo correo y [verificado](accounts.md#añadir-una-persona). Un buzón compartido recibe los correos, pero para decidir hace falta entrar con una cuenta.
- **`CONTACT_EMAIL`** es el correo al que puede escribir quien tiene dudas. Lo ve quien avisa de que un formulario pide contraseñas, para que cuente si ya la había escrito. Mejor un buzón que atienda alguien siempre que el de una persona.

Quien administra puede [suspender un formulario](guide/reports.md#suspender-un-formulario) mientras lo revisa, y dejarlo cerrado. No ve las respuestas de nadie, sólo cuántas hay. También [agrupa los formularios en secciones](guide/sections.md) en la página de inicio. Mientras `ADMINISTRATORS` esté vacío, al pie de los formularios no pone nada y no se puede avisar, y tampoco hay secciones.

> [!IMPORTANT]
> En producción empieza vacío. Rellénalo antes de que cualquiera pueda crear formularios.

### Los ficheros que se adjuntan

Un formulario puede pedir ficheros. En producción, un antivirus, [ClamAV](https://www.clamav.net/), los mira según llegan, y los que tienen un virus no se guardan. No hay que
prepararlo: se instala con lo demás.

- **Usa 1 GB de memoria.** Si la máquina no lo tiene, instala con `ANTIVIRUS=no`. Entonces no se pueden publicar formularios que pidan ficheros, ni dar documentos para descargar. Se cambia cuando
  haga falta:
  `./kaduforms start ANTIVIRUS=yes`.
- **Se actualiza solo** cada cuatro horas, desde `database.clamav.net` por el puerto 443. Si la máquina no sale a Internet, se queda con los virus que conocía cuando salió esa versión.
  `./kaduforms logs antivirus` dice si puede.
- **No ve dentro de un fichero cifrado** con contraseña, y ningún antivirus los conoce todos. Quien abre un fichero que ha mandado alguien necesita también el de su ordenador.
- **Si deja de funcionar**, no se puede adjuntar nada hasta que vuelva, y el resto de los formularios sigue igual.

Cada fichero puede ocupar hasta 50 MB. Con `LARGEST_FILE` ese máximo se cambia, hasta 100. Quien crea un formulario puede pedirlos más pequeños, y cuántos.

Se guardan en la base de datos, con las respuestas, así que [las copias de seguridad](#copias-de-seguridad) los llevan dentro y crecen con ellos. **Calcula el disco:** 1000 respuestas con
dos ficheros de 2 MB son 4 GB, y otros tantos cada copia. Los que alguien sube y no llega a enviar se borran a los siete días. Cada persona que ha entrado con su cuenta puede subir 3 GB cada diez
minutos y 20 GB en un día, y lo mismo desde cada red si no ha entrado nadie, para que no se llene el disco.

> [!IMPORTANT]
> Con `HTTPS=external`, el proxy de la universidad también tiene que dejar pasar ficheros de ese tamaño. En nginx es `client_max_body_size 100m;`, porque sin eso sólo admite 1 MB.

## Las opciones

Están en el fichero `.env`, cada una con su explicación. Se cambian de dos formas:

```bash
./kaduforms start INSTITUTION_NAME="Instituto Superior de Muestra"   # en un paso
./kaduforms start                                                    # después de editar .env
```

Antes de cambiar nada se comprueba todo. Si algo está mal, el mensaje dice qué opción es, y lo que estaba funcionando sigue igual.

| Opción | Qué es | Si no se dice |
|---|---|---|
| `DEPLOYMENT` | `trial` (de prueba) o `production` (de producción). No se puede cambiar | Hay que decirlo |
| `INSTITUTION_NAME` | Nombre de la universidad | En producción, hay que decirlo |
| `INSTITUTION_COLOR` | [Color de la universidad](#el-color-y-el-logotipo), como `#7b1e3a` | El de Kadu Forms |
| `PUBLIC_URL` | Dirección que se escribe en el navegador | En producción, hay que decirla |
| `HTTPS` | `automatic`, con Let's Encrypt, o `external`, detrás de otro proxy | `automatic` en producción |
| `LISTEN` | Con `HTTPS=external`, dirección y puerto donde escucha | `127.0.0.1:8080` |
| `PROXY_ADDRESS` | Con `HTTPS=external` y [el proxy en otra máquina](#el-certificado), su dirección IP. Valen varias separadas por comas, y rangos como `192.0.2.0/24` | El proxy está en esta máquina |
| `ANTIVIRUS` | [El antivirus](#los-ficheros-que-se-adjuntan) de los ficheros que se adjuntan: `yes` o `no` | `yes` en producción |
| `LARGEST_FILE` | Lo que puede ocupar cada fichero, en megabytes, hasta 100 | `50` |
| `DELETE_SUBMISSIONS` | [Si se pueden eliminar respuestas](#lo-que-se-ha-eliminado), y los formularios que las tienen: `yes` o `no` | `yes` |
| `EMAIL_SERVER` | [Servidor de correo](#el-correo) y su puerto, como `smtp.example.org:587` | No se envía ninguno |
| `EMAIL_FROM` | Dirección desde la que se envían los correos | Si hay servidor, hay que decirla |
| `EMAIL_USER` y `EMAIL_PASSWORD` | Usuario y contraseña del servidor de correo | Entra sin ellos |
| `INBOX_SERVER` | Servidor IMAP del buzón donde se [reciben solicitudes por correo](#recibir-solicitudes-por-correo), y su puerto, como `imap.example.org:993` | No se reciben |
| `INBOX_ADDRESS` | Dirección de ese buzón | Si hay servidor, hay que decirla |
| `INBOX_USER` e `INBOX_PASSWORD` | Usuario y contraseña del buzón | El usuario es la dirección |
| `INBOX_TOKEN_URL`, `INBOX_CLIENT_ID` e `INBOX_CLIENT_SECRET` | En lugar de la contraseña, [una aplicación registrada](#con-microsoft-365) | Entra con la contraseña |
| `INBOX_SCOPE` | Con una aplicación registrada, el permiso que se pide | El de Microsoft 365 |
| `INVITATIONS_PER_DAY` | A cuántas personas puede escribir cada una en un día, para [invitarlas a responder](guide/inviting.md), para avisarles de lo que ha [añadido para ellas](guide/delivering.md) o para [recordarles lo que falta](guide/missing.md#recordárselo). De 1 a 999999 | 2000 |
| `ADMINISTRATORS` | Correos de [quien revisa las denuncias](#quién-revisa-las-denuncias) y lleva las secciones, separados por comas | No se puede avisar de un formulario, ni hay secciones |
| `CONTACT_EMAIL` | Correo al que escribe quien tiene dudas | Con `ADMINISTRATORS`, hay que decirlo |
| `PRIVACY_URL`, `ACCESSIBILITY_URL` y `LEGAL_NOTICE_URL` | [Páginas de la universidad](#las-páginas-de-la-universidad) que se enlazan al pie | No se enlazan |
| `TIME_ZONE` | Zona horaria de la universidad: la de las fechas de los correos, la del día en que se responde y la de los días del resumen, como `Atlantic/Canary` | `Europe/Madrid` |
| `LANGUAGES` | [Idiomas](#los-idiomas) de la página de inicio y de «Mis envíos», separados por comas | `es,ca,en,eu,gl` |
| `FORM_CREATORS_GROUP` | [Grupo que puede crear formularios](accounts.md#quién-puede-crear-formularios) | Cualquiera que entre |

El fichero tiene también cinco contraseñas que se generan al instalar. No las compartas. La única que vas a necesitar es
`KEYCLOAK_ADMIN_PASSWORD`, para [administrar las cuentas](accounts.md#administrar-las-cuentas).

Para lo que no está en esta lista, crea un fichero `compose.override.yaml` junto al guion, con las normas de
[Docker Compose](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/). El guion no lo toca nunca.

### Los idiomas

Quien responde lee la página de inicio y **Mis envíos** en el idioma de su navegador, o en el que elige arriba. Están en castellano (`es`), catalán (`ca`), inglés (`en`), euskera (`eu`) y gallego (`gl`).

Con `LANGUAGES` se eligen cuáles y en qué orden:

```bash
./kaduforms start LANGUAGES=gl,es,en
```

- **El primero es el de quien no lee ninguno de ellos,** por ejemplo quien tiene el navegador en alemán.
- **Con uno solo** no hay nada que elegir, y todo el mundo lo ve en ese.
- **Cada formulario va aparte:** sus idiomas los decide [quien lo crea](guide/editor.md#traducirlo-a-otros-idiomas).

Las páginas para crear y gestionar formularios están en castellano.

## Copias de seguridad

```bash
./kaduforms backup
```

Guarda en un solo fichero, dentro de `backups/`, todo lo que hace falta para tener lo mismo otra vez: las opciones, la versión, los formularios, las
respuestas con sus ficheros, las cuentas y el logotipo. No hay que parar nada, y nadie lo nota.

> [!WARNING]
> Ese fichero tiene los datos de todas las personas que han respondido y las contraseñas de la instalación, sin cifrar. Guárdalo donde sólo lo pueda
> leer quien administra Kadu Forms.

### Una cada noche

Kadu Forms no las hace solo, ni las lleva a otra máquina: usa lo que ya tenga la universidad. Por ejemplo, con `cron`, una a las tres de la
mañana en un disco de red, donde se borran las de hace más de un mes:

```text
0 3 * * * /srv/kaduforms/kaduforms backup /mnt/copias/kaduforms-$(date +\%F).tar && find /mnt/copias -name 'kaduforms-*.tar' -mtime +31 -delete
```

Si el comando falla, devuelve un error y no deja un fichero a medias. Prueba de vez en cuando a recuperar una: una copia que nadie ha probado puede
no servir.

### Lo que se ha eliminado

Quien crea un formulario puede [eliminar sus respuestas](guide/submissions.md#eliminarlas), con sus ficheros, y también [el formulario](guide/README.md#eliminar-un-formulario), que está 30 días en una papelera. En la instalación
desaparecen, pero **siguen en las copias que ya había**. Por eso
conviene borrar las copias antiguas, como hace el ejemplo de arriba con las de más de un mes: así se sabe cuánto tarda en no quedar nada. Si recuperas una copia, vuelve también lo que se eliminó después de
hacerla, y hay que eliminarlo otra vez.

Si la universidad tiene que conservar todo lo que recibe, instala o arranca con `DELETE_SUBMISSIONS=no`. Entonces nadie puede eliminar ninguna respuesta, ni un
formulario que las tenga. Se cambia cuando haga falta.

### Recuperar una copia

```bash
./kaduforms restore backups/kaduforms-2027-01-15-030000.tar
```

Deja todo como estaba en la copia, también la versión. **Se pierde lo que haya cambiado o llegado después**, y por eso pregunta antes. Si el fichero
está roto, lo que había sigue igual.

Para llevar la instalación a otra máquina, copia en un directorio vacío el fichero `kaduforms` y la copia, y ejecuta ahí ese mismo comando. Antes, para o
quita la de la primera máquina, y cambia adónde lleva el nombre.

## Pasar a una versión nueva

1. Lee qué cambia en las [notas de la versión](https://github.com/kadulabs/kforms/releases).
2. Descarga el `kaduforms` de esa versión y ponlo en lugar del que tienes. Sin eso, el comando no sabe a cuál pasar.
3. Ejecuta:

   ```bash
   ./kaduforms upgrade
   ```

Primero guarda una copia. Después cambia de versión, con las mismas opciones, los formularios, las respuestas y las cuentas. Mientras arranca, uno o
dos minutos, los formularios no se pueden abrir: elige una hora tranquila.

Si la versión nueva no arranca, dice cómo volver a la de antes, con la copia que acaba de guardar. No se puede pasar a una versión anterior de otra
forma.

## El día a día

| Comando | Qué hace |
|---|---|
| `./kaduforms status` | Dice la versión y qué está funcionando |
| `./kaduforms logs` | Enseña lo que dice cada servicio. No tiene respuestas. Si alguien no consigue entrar, dice con qué usuario y desde dónde |
| `./kaduforms logo <fichero>` | Pone o cambia [el logotipo](#el-color-y-el-logotipo) |
| `./kaduforms try-email <dirección>` | Envía un correo de prueba, o dice por qué no se puede |
| `./kaduforms try-inbox` | Entra en [el buzón de las solicitudes](#recibir-solicitudes-por-correo), o dice por qué no puede. No cambia nada |
| `./kaduforms stop` y `./kaduforms start` | Lo para y lo arranca. No se pierde nada |
| `./kaduforms backup` | Guarda [una copia de todo](#copias-de-seguridad) |
| `./kaduforms restore <copia>` | Lo deja [como estaba en esa copia](#recuperar-una-copia) |
| `./kaduforms upgrade` | Pasa a [la versión del guion](#pasar-a-una-versión-nueva) |
| `./kaduforms uninstall` | Lo quita, y conserva las opciones y los datos |
| `./kaduforms uninstall --data` | Lo quita y lo borra todo, menos las copias, después de preguntar |

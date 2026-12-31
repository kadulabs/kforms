# Instalar Kadu Forms

> [!NOTE]
> Todavía no hay una versión publicada. Mientras tanto, se instala [desde el código](#desde-el-código).

Una instalación es para una sola universidad, y se queda en sus propios servidores.

## Qué hace falta

- Una máquina con Linux, y [Docker](https://docs.docker.com/engine/install/) con Compose. No hay que instalar nada más.
- Unos 900 MB de memoria y 1,7 GB de disco, más las respuestas. Es lo medido hoy. La mayor parte es de Keycloak, el servicio de las
  cuentas.
- La máquina en hora. Los plazos de los formularios y la fecha de cada respuesta salen de su reloj: `timedatectl` dice si está sincronizado.

## Probarlo

En un directorio vacío, con el fichero `kforms`:

```bash
./kforms install DEPLOYMENT=trial
```

Tarda uno o dos minutos la primera vez, y al terminar dice la dirección, que es <http://localhost:8080>. Ahí hay unos formularios de
ejemplo para rellenar. Para ver el otro lado, el de quien los gestiona, entra en «Mis formularios» como una de estas personas:

| Usuario | Contraseña | Quién es |
|---|---|---|
| `ines` | `ines` | Puede crear formularios, y los de ejemplo son suyos |
| `marcos` | `marcos` | No puede crearlos |

Una instalación de prueba no envía correos: los que enviaría se leen en <http://localhost:8080/mail/>.

Si ese puerto está ocupado, elige otro:

```bash
./kforms install DEPLOYMENT=trial PUBLIC_URL=http://localhost:9000
```

Una instalación de prueba sólo se ve desde la propia máquina y **no se puede convertir en una de producción**. Para quitarla sin dejar
rastro:

```bash
./kforms uninstall --data
```

### Desde el código

Para tener lo último sin esperar a una versión, hace falta además Git. Construye las imágenes en la máquina, que tarda unos minutos, y pon el
guion en un directorio vacío:

```bash
git clone https://github.com/kadulabs/kforms.git
kforms/scripts/images.sh
mkdir forms && cp kforms/kforms forms/ && cd forms
```

Desde ahí, todo es igual que con una versión publicada.

## En producción

Hace falta un nombre, como `forms.example.org`, que lleve a la máquina. Sin opciones, el guion pregunta lo que necesita:

```bash
./kforms install
```

Con opciones no pregunta nada, para que lo pueda ejecutar otro programa:

```bash
./kforms install DEPLOYMENT=production \
  INSTITUTION_NAME="Universidad de Ejemplo" \
  PUBLIC_URL=https://forms.example.org
```

Al terminar, sigue con [las cuentas](accounts.md): todavía no hay ninguna, así que nadie puede entrar.

### El certificado

- **Con Let's Encrypt.** Es lo que hace si no se le dice otra cosa. Los puertos 80 y 443 de la máquina tienen que estar libres y verse
  desde Internet.
- **Con el proxy que ya tiene la universidad.** Añade `HTTPS=external`. Kadu Forms escucha sin certificado en `127.0.0.1:8080`, y el
  proxy le pasa las peticiones, con la dirección de quien las hace en `X-Forwarded-For`. Si el proxy está en otra máquina, cambia dónde
  escucha con `LISTEN`, y deja pasar sólo a ese proxy.

> [!WARNING]
> El certificado de Let's Encrypt todavía no se ha probado con una dirección pública. Sólo se ha comprobado su configuración.

### El color y el logotipo

Con ellos, quien abre un formulario reconoce que es de su universidad. Se ven en todas las páginas, también en la de entrar.

```bash
./kforms start INSTITUTION_COLOR=#7b1e3a
./kforms logo logotipo.svg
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

- Si es blanco o muy claro, pon el que esté hecho para fondo oscuro: `./kforms logo logotipo-blanco.svg --dark`. Se ve sobre una placa oscura.
- Para cambiarlo, repite el comando con otro fichero. Para quitarlo, `./kforms logo --none`. Se nota al recargar la página.
- Se guarda con los datos. El fichero no hace falta después.

### El correo

Kadu Forms avisa por correo de las respuestas nuevas y envía a quien responde una copia de la suya, si el formulario lo pide. Keycloak envía el enlace para
recuperar la contraseña. Los dos usan el servidor de correo de la universidad:

```bash
./kforms start EMAIL_SERVER=smtp.example.org:587 EMAIL_FROM=formularios@example.org
```

Si el servidor pide usuario y contraseña, escríbelos en `EMAIL_USER` y `EMAIL_PASSWORD`, dentro del fichero `.env`. En la orden también
funcionan, pero la contraseña se quedaría en el historial de la terminal.

Después, comprueba que sale:

```bash
./kforms try-email nombre@example.org
```

Si no se puede enviar, dice por qué y qué opción hay que mirar.

| Puerto | Cómo va el correo hasta el servidor |
|---|---|
| 587 | Cifrado. Si el servidor no puede, no se envía |
| 465 | Cifrado desde el principio |
| Otro, como el 25 | Con contraseña, cifrado siempre. Sin ella, Kadu Forms lo cifra si el servidor puede, y Keycloak no lo cifra |

Sin servidor de correo todo lo demás funciona. Quien gestiona un formulario ve que ahí no se envían avisos, y quien olvida su contraseña tiene
que pedir otra a quien administra las cuentas.

## Las opciones

Están en el fichero `.env`, cada una con su explicación. Se cambian de dos formas:

```bash
./kforms start INSTITUTION_NAME="Instituto Superior de Muestra"   # en un paso
./kforms start                                                    # después de editar .env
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
| `EMAIL_SERVER` | [Servidor de correo](#el-correo) y su puerto, como `smtp.example.org:587` | No se envía ninguno |
| `EMAIL_FROM` | Dirección desde la que se envían los correos | Si hay servidor, hay que decirla |
| `EMAIL_USER` y `EMAIL_PASSWORD` | Usuario y contraseña del servidor de correo | Entra sin ellos |
| `TIME_ZONE` | Zona horaria de las fechas que van en los correos, como `Atlantic/Canary` | `Europe/Madrid` |
| `FORM_CREATORS_GROUP` | [Grupo que puede crear formularios](accounts.md#quién-puede-crear-formularios) | Cualquiera que entre |

El fichero tiene también cinco contraseñas que se generan al instalar. No las compartas. La única que vas a necesitar es
`KEYCLOAK_ADMIN_PASSWORD`, para [administrar las cuentas](accounts.md#administrar-las-cuentas).

Para lo que no está en esta lista, crea un fichero `compose.override.yaml` junto al guion, con las normas de
[Docker Compose](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/). El guion no lo toca nunca.

## Copias de seguridad

```bash
./kforms backup
```

Guarda en un solo fichero, dentro de `backups/`, todo lo que hace falta para tener lo mismo otra vez: las opciones, la versión, los formularios, las
respuestas, las cuentas y el logotipo. No hay que parar nada, y nadie lo nota.

> [!WARNING]
> Ese fichero tiene los datos de todas las personas que han respondido y las contraseñas de la instalación, sin cifrar. Guárdalo donde sólo lo pueda
> leer quien administra Kadu Forms.

### Una cada noche

Kadu Forms no las hace solo, ni las lleva a otra máquina: usa lo que ya tenga la universidad. Por ejemplo, con `cron`, una a las tres de la
mañana en un disco de red, donde se borran las de hace más de un mes:

```text
0 3 * * * /srv/kforms/kforms backup /mnt/copias/kforms-$(date +\%F).tar && find /mnt/copias -name 'kforms-*.tar' -mtime +31 -delete
```

Si el comando falla, devuelve un error y no deja un fichero a medias. Prueba de vez en cuando a recuperar una: una copia que nadie ha probado puede
no servir.

### Recuperar una copia

```bash
./kforms restore backups/kforms-2027-01-15-030000.tar
```

Deja todo como estaba en la copia, también la versión. **Se pierde lo que haya cambiado o llegado después**, y por eso pregunta antes. Si el fichero
está roto, lo que había sigue igual.

Para llevar la instalación a otra máquina, copia en un directorio vacío el fichero `kforms` y la copia, y ejecuta ahí ese mismo comando. Antes, para o
quita la de la primera máquina, y cambia adónde lleva el nombre.

## Pasar a una versión nueva

1. Lee qué cambia en las [notas de la versión](https://github.com/kadulabs/kforms/releases).
2. Descarga el `kforms` de esa versión y ponlo en lugar del que tienes. Sin eso, el comando no sabe a cuál pasar.
3. Ejecuta:

   ```bash
   ./kforms upgrade
   ```

Primero guarda una copia. Después cambia de versión, con las mismas opciones, los formularios, las respuestas y las cuentas. Mientras arranca, uno o
dos minutos, los formularios no se pueden abrir: elige una hora tranquila.

Si la versión nueva no arranca, dice cómo volver a la de antes, con la copia que acaba de guardar. No se puede pasar a una versión anterior de otra
forma.

## El día a día

| Comando | Qué hace |
|---|---|
| `./kforms status` | Dice la versión y qué está funcionando |
| `./kforms logs` | Enseña lo que dice cada servicio. No tiene respuestas. Si alguien no consigue entrar, dice con qué usuario y desde dónde |
| `./kforms logo <fichero>` | Pone o cambia [el logotipo](#el-color-y-el-logotipo) |
| `./kforms try-email <dirección>` | Envía un correo de prueba, o dice por qué no se puede |
| `./kforms stop` y `./kforms start` | Lo para y lo arranca. No se pierde nada |
| `./kforms backup` | Guarda [una copia de todo](#copias-de-seguridad) |
| `./kforms restore <copia>` | Lo deja [como estaba en esa copia](#recuperar-una-copia) |
| `./kforms upgrade` | Pasa a [la versión del guion](#pasar-a-una-versión-nueva) |
| `./kforms uninstall` | Lo quita, y conserva las opciones y los datos |
| `./kforms uninstall --data` | Lo quita y lo borra todo, menos las copias, después de preguntar |

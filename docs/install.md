# Instalar Kadu Forms

> [!NOTE]
> Todavía no hay una versión publicada: esta guía describe la que se está preparando. De momento, una instalación
> de prueba tiene formularios de ejemplo que se pueden rellenar y enviar, y una de producción no tiene ninguno. Todavía no hay copias de
> seguridad: no la uses para nada que no puedas perder.

Una instalación es para una sola universidad, y se queda en sus propios servidores.

## Qué hace falta

- Una máquina con Linux, y [Docker](https://docs.docker.com/engine/install/) con Compose. No hay que instalar nada más.
- Unos 110 MB de memoria y 900 MB de disco, más las respuestas. Es lo medido hoy, y crecerá cuando llegue el inicio de sesión.

## Probarlo

En un directorio vacío, con el fichero `kforms`:

```bash
./kforms install DEPLOYMENT=trial
```

Al terminar dice la dirección, que es <http://localhost:8080>. Ahí hay unos formularios de ejemplo para probar. Si ese puerto está ocupado, elige otro:

```bash
./kforms install DEPLOYMENT=trial PUBLIC_URL=http://localhost:9000
```

Una instalación de prueba sólo se ve desde la propia máquina y **no se puede convertir en una de producción**. Para quitarla sin dejar
rastro:

```bash
./kforms uninstall --data
```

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

### El certificado

- **Con Let's Encrypt.** Es lo que hace si no se le dice otra cosa. Los puertos 80 y 443 de la máquina tienen que estar libres y verse
  desde Internet.
- **Con el proxy que ya tiene la universidad.** Añade `HTTPS=external`. Kadu Forms escucha sin certificado en `127.0.0.1:8080`, y el
  proxy le pasa las peticiones. Si el proxy está en otra máquina, cambia dónde escucha con `LISTEN`, y deja pasar sólo a ese proxy.

> [!WARNING]
> El certificado de Let's Encrypt todavía no se ha probado con una dirección pública. Sólo se ha comprobado su configuración.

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
| `PUBLIC_URL` | Dirección que se escribe en el navegador | En producción, hay que decirla |
| `HTTPS` | `automatic`, con Let's Encrypt, o `external`, detrás de otro proxy | `automatic` en producción |
| `LISTEN` | Con `HTTPS=external`, dirección y puerto donde escucha | `127.0.0.1:8080` |

El fichero tiene también la contraseña de la base de datos, que se genera al instalar. No la cambies ni la compartas.

Para lo que no está en esta lista, crea un fichero `compose.override.yaml` junto al guion, con las normas de
[Docker Compose](https://docs.docker.com/compose/how-tos/multiple-compose-files/merge/). El guion no lo toca nunca.

## El día a día

| Comando | Qué hace |
|---|---|
| `./kforms status` | Dice la versión y qué está funcionando |
| `./kforms logs` | Enseña lo que dice cada servicio. No tiene datos de las personas |
| `./kforms stop` y `./kforms start` | Lo para y lo arranca. No se pierde nada |
| `./kforms uninstall` | Lo quita, y conserva las opciones y los datos |
| `./kforms uninstall --data` | Lo quita y lo borra todo, después de preguntar |

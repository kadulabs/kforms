# Propuesta

## Why

Hoy, para ver la página, hay que clonar el repositorio e instalar Node.js. Quien instala Kadu Forms en una universidad sólo tiene una
máquina con Docker, y tiene que elegir dos cosas: su nombre y su dirección. El requisito RNF-01 pide un solo comando.

Es la segunda pieza de la versión 0.1. Las siguientes le añaden servicios, así que sale más barato tenerlo ahora que después.

## What Changes

- Un guion, `./kforms`, que es un solo fichero y sólo necesita Docker. Instala, arranca, para, enseña qué está funcionando y lo quita.
- La primera pregunta es si la instalación es de prueba o de producción, y no se puede cambiar después (RNF-07).
- Las opciones están en un fichero, `.env`, que el guion escribe y comprueba. El nombre de la universidad es una de ellas (RNF-02).
- Una imagen con todo, que lleva dentro el fichero de Compose de su versión.
- En producción, HTTPS con un certificado de Let's Encrypt, o detrás de un proxy que la universidad ya tenga.

Está terminado cuando, en un directorio vacío de una máquina que sólo tiene Docker, un comando deja la página funcionando y otro no deja
nada detrás.

**Queda fuera:**

- La base de datos y sus copias, y Keycloak: llegan con la primera función que los usa, en la 0.3 y en la 0.4. Todavía no hay nada que
  copiar.
- Actualizar: llega con la primera versión publicada. Hasta entonces no hay a qué actualizar.
- Un certificado propio, en ficheros. Se resuelve con un proxy delante, y nadie lo ha pedido.

**Descartado:**

- *Sólo un fichero de Compose, sin guion.* Habría que escribir las opciones a mano, y nada las comprobaría.
- *Kubernetes.* Una máquina es suficiente para una universidad, y es una cosa más que saber.
- *Que una instalación de prueba se convierta en una de producción.* La de prueba tiene personas de ejemplo con contraseñas conocidas.

## Capabilities

### New Capabilities

- `installation`: cómo se instala, se configura, se arranca, se para y se quita Kadu Forms en una máquina con Docker.

### Modified Capabilities

Ninguna.

## Impact

Nuevo: `kforms`, `Dockerfile`, `compose.release.yaml` y el comando de la imagen que escribe `.env`. La integración continua construye la
imagen, la instala en un directorio vacío y pasa allí las pruebas del navegador. Todavía no se publica nada.

# Diseño

## Context

El guion sólo necesita Docker. Los datos están en dos bases de datos del mismo PostgreSQL, la de Kadu Forms y la de Keycloak, y las opciones, en `.env`. La
versión está escrita en `compose.yaml`.

## Decisions

- **Una copia es un `.tar`** con `.env`, `compose.yaml`, un volcado de cada base de datos y, si lo hay, `compose.override.yaml`. Lleva la versión, así que se
  recupera con la misma.
- **La escribe `pg_dump` mientras todo sigue funcionando.** Cada volcado es coherente por sí mismo. Entre los dos pasan segundos, y lo único que comparten es quién es
  cada persona.
- **Tiene las contraseñas de la instalación y los datos de todo el mundo.** Sólo lo puede leer quien lo crea, y la guía avisa.
- **Al recuperar, los datos se cargan en dos bases de datos nuevas,** y sólo al final cambian de nombre con las de antes. Si el fichero está roto, lo que había
  sigue funcionando sin haberse parado.
- **Las contraseñas de la base de datos pasan a ser las de la copia,** porque el `.env` también lo es.
- **Una copia de prueba no se recupera sobre una de producción, ni al revés.** Son proyectos distintos de Compose, y quedarían los dos a medias.
- **El guion lleva escrita su versión.** Para actualizar se descarga el nuevo encima del viejo y se ejecuta `./kforms upgrade`, que hace una copia, cambia los
  ficheros y arranca. A una versión anterior no se pasa: sus programas no conocen los cambios de la base de datos.
- **Las pruebas de esta parte instalan una de producción,** que hasta ahora sólo se comprobaba leyendo su configuración, y pueden ir a la vez que las de la de prueba.

## Risks / Trade-offs

- [Lo que llega entre la copia y una vuelta atrás se pierde] → el comando lo dice antes de seguir.
- [La copia se queda en la misma máquina] → la guía explica cómo llevarla fuera cada noche.
- [Todavía no hay una versión publicada de la que venir] → la prueba actualiza entre dos imágenes del mismo código, con número distinto. Cuando la haya, partirá de
  ella.

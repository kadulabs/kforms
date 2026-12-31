# Publicar una versión

Una versión son dos imágenes en `ghcr.io/kadulabs`, `kaduforms` y `kaduforms-keycloak`, el fichero `kaduforms` que las instala y el sitio de la documentación. Todo se publica junto.

- **Cada cambio que se integra** y toca algo más que la documentación publica las imágenes con la etiqueta `edge`. Sirven para probar lo que viene: `KADUFORMS_VERSION=edge ./kaduforms install DEPLOYMENT=trial`.
- **Siempre hay un *pull request* abierto con la versión siguiente.** Su número y sus notas salen de los títulos de los cambios. Integrarlo es publicarla.
- **La persona responsable da el sí** a cada versión que lleva algo nuevo, como la `0.8.0`. A la que sólo corrige, como la `0.7.1`, no hace falta.

## Antes de integrarlo

- [ ] Instalarla en un directorio vacío siguiendo [la guía](../install.md) palabra por palabra, de prueba y de producción.
- [ ] Pasar a ella desde la última, con formularios y respuestas.
- [ ] Usar lo nuevo como lo haría una persona.
- [ ] Leer las notas. Lo que pide hacer algo al actualizar va lo primero, y sale de `BREAKING CHANGE:` en el cambio que lo trae.
- [ ] Aprobar sus comprobaciones. Lo abre GitHub Actions, así que esperan a que alguien lo haga.

## Después

- [ ] Descargar el `kaduforms` de la versión como cualquiera, instalarla y mirar `./kaduforms status`.
- [ ] Abrir la documentación y seguir un enlace al código: tiene que llevar a la etiqueta de esa versión.

## Dónde está el número

En la primera línea de `kaduforms` que dice `x-release-please-version`, y en ningún otro sitio del repositorio. Al construir las imágenes se escribe en el fichero de Compose que llevan dentro, y el guion instala las que tienen su mismo número.

## La primera vez

Lo hace quien administra el repositorio, porque el agente no puede cambiar sus ajustes:

1. En **Settings → Actions → General**, marca **Allow GitHub Actions to create and approve pull requests**.
2. En **Settings → Pages**, elige **GitHub Actions** en **Source**.
3. Cuando se publique la primera `edge`, en los ajustes de cada una de las dos imágenes, **Change visibility → Public**. Si no, sólo las puede descargar quien trabaja en el proyecto.

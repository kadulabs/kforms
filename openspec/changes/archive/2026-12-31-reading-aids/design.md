# Diseño

## Context

Las páginas de quien responde comparten un marco, `FormFrame`, y todos sus colores y tamaños salen de las variables de `tokens.css`, en `rem`.

## Decisions

- **Lo elegido va en clases de `<html>`,** que pone el marco al aparecer y quita al irse. Las demás páginas no cambian.
- **El tamaño cambia la letra de `<html>`,** así que crece todo lo que está en `rem`. Los cortes de anchura no se mueven con ella, y por eso se comprueba también que con el
  mayor tamaño no haga falta desplazarse de lado en 320 píxeles.
- **Cada fondo es un juego de valores para las mismas variables.** El color de la universidad se aclara lo justo para que se lea sobre lo oscuro, con la misma cuenta que
  ya lo oscurece sobre lo claro. Al imprimir se usa siempre el claro.
- **La banda va por encima y no recoge las pulsaciones,** salvo en su tirador, que se mueve también con las flechas. Sigue al puntero y al dedo, y con el teclado va a la pregunta
  que tiene el foco.
- **Se escucha bloque a bloque,** con un botón en cada uno que sólo aparece si se pide. Leer una página entera obligaría a esperar para volver a oír una pregunta.
- **Para escuchar se usan las voces del aparato** (`speechSynthesis`), sólo las que el navegador marca como locales y en el idioma del formulario. Las otras mandan el texto
  fuera. Si no hay ninguna, esa parte no aparece.
- **Se guarda en el navegador,** en una sola entrada. Si no deja guardar, vale mientras la página esté abierta.

## Risks / Trade-offs

- [Un navegador sin voces locales, como algunos de Linux] → quien usa un lector de pantalla tiene ya el suyo; la guía lo explica.
- [Un color de la universidad muy oscuro sobre fondo oscuro] → se aclara hasta el contraste que pide el nivel AA, y se prueba con varios colores.

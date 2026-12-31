# Diseño

## Context

Los estilos ya calculan todos los colores a partir de uno, `--brand`, con el contraste que hace falta. La página de entrar es de Keycloak, que usa esos mismos
estilos y está en la misma dirección que Kadu Forms.

## Decisions

- **El servidor escribe una hoja de estilos, `/brand/style.css`,** con el color y con el logotipo de la página de entrar. La enlazan la aplicación y la página de
  Keycloak, así que ninguna de las dos se compila ni se configura para cada universidad.
- **El color es la opción `INSTITUTION_COLOR`,** como `#7b1e3a`. Sólo se acepta escrito así, para que no pueda ser otra cosa dentro de una hoja de estilos.
- **El logotipo se guarda en la base de datos,** con un comando que lo comprueba antes: `./kforms logo fichero.svg`. Así va en la copia de seguridad, y se ve
  sin parar nada.
- **SVG o PNG, hasta 500 kB,** y se reconocen por lo que contienen, no por su nombre.
- **De su forma depende cómo se enseña.** Si mide dos veces y media más de ancho que de alto, o más, el nombre ya está escrito en él y va solo. Si no, el nombre
  va al lado. Quien no lo ve oye el nombre una vez en los dos casos.
- **Uno hecho para fondo oscuro se pone con `--dark`,** y lleva detrás una placa oscura. No se usa el color de la universidad, que puede ser claro.
- **Su dirección lleva un resumen del contenido:** el navegador lo guarda para siempre, y al cambiarlo pide otro.
- **Un SVG puede llevar programas.** Se sirve con una política que no deja ejecutar nada, por si alguien lo abre solo.

## Risks / Trade-offs

- [Un logotipo apaisado puede no llevar el nombre] → se oye igual con un lector de pantalla. Se puede arreglar con un logotipo que lo lleve.
- [El dibujo de la pestaña del navegador sigue siendo el de Kadu Forms] → no se puede sacar de un logotipo cualquiera sin que quede ilegible.

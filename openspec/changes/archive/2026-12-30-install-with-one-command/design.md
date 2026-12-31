# Diseño

## Context

Las partes, y por qué un guion con un fichero de Compose, están en la [arquitectura](../../../../docs/development/architecture.md#la-instalación).
Aquí está lo que hubo que elegir para escribirlo.

## Decisions

- **La lógica está en la imagen, y el guion sólo ordena los pasos.** Un comando, escrito en TypeScript, lee el `.env` que haya, lo
  comprueba todo y escribe el completo. Tiene sus propias pruebas, que no necesitan Docker. Descartado: comprobar en Bash.
- **`.env` tiene tres partes:** las opciones, los secretos y lo que se calcula a partir de las opciones. Lo último se vuelve a escribir cada
  vez. Así sabe Compose qué entrada tiene que arrancar.
- **Hay dos entradas, y arranca una.** Una consigue el certificado y usa los puertos 80 y 443. La otra escucha sin él, para una instalación
  de prueba y para quien ya tiene un proxy. Compose no sabe decidir solo si publica un puerto. Descartado: una entrada que publica siempre
  los dos, porque el puerto puede estar ocupado.
- **Los nombres tienen una lista de caracteres permitidos.** Compose da un significado a algunos, como `$`. En la lista están las letras de
  cualquier idioma, el apóstrofo y los signos habituales, y con ella no hay que escapar nada.
- **La imagen conserva la estructura del repositorio.** Node.js ejecuta el TypeScript de `packages/`, pero no el de `node_modules`.
- **La página se compila una sola vez**, en la plataforma de quien construye, porque el resultado es el mismo en todas.

## Risks / Trade-offs

- [El certificado de Let's Encrypt no se puede probar en la integración continua, porque necesita una dirección pública] → la prueba mira la
  configuración, y la guía dirá que no se ha probado hasta que alguien lo haga.
- [Con `HTTPS=external`, el servidor se fía de lo que dice el proxy de delante] → sólo escucha en la propia máquina, salvo que `LISTEN` diga
  otra cosa.

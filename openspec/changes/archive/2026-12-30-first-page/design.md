# Diseño

## Context

La tecnología y las partes ya están decididas en la [arquitectura](../../../../docs/development/architecture.md). Aquí sólo está lo que hubo
que elegir para empezar.

## Decisions

- **El servidor ejecuta su TypeScript directamente**, sin compilarlo. Node.js no ejecuta el de `node_modules`, pero los paquetes del
  espacio de trabajo son enlaces a `packages/`, y esos sí. Descartado: compilar cada paquete, que es un paso más al desarrollar y en la
  imagen.
- **Las reglas de la arquitectura son pruebas.** Una lee lo que importa cada paquete y dice qué no está permitido. Descartado: una
  herramienta para eso, que es otra biblioteca para ahorrar cuarenta líneas.
- **Cada ruta de la API dice quién la puede usar**, y si a una le falta, el servidor no arranca. Con una sola ruta no cuesta nada. Con
  cuarenta, alguien tendría que mirarlas todas.
- **Las cabeceras de seguridad están escritas a mano.** Son cinco. Descartado: `@fastify/helmet`, que escribe algunas que sólo sirven en
  navegadores que ya no usa nadie.
- **La página pide el nombre a la API**, y el servidor no lo escribe dentro del HTML. Así, los ficheros compilados son los mismos para
  todas las universidades.
- **Las pruebas del navegador arrancan el servidor real** con la página compilada. No hay pruebas aparte de los componentes de React: con
  tan poco código comprobarían lo mismo.
- **oxlint y Prettier.** `typescript-eslint` todavía no funciona con TypeScript 7.

## Risks / Trade-offs

- [El TypeScript que ejecuta Node.js tiene menos sintaxis: ni enumeraciones ni decoradores] → el compilador la rechaza, con
  `erasableSyntaxOnly`.
- [Con los marcos prohibidos, un formulario no se puede incrustar en otro sitio] → todavía no se puede hacer. Cuando llegue, sólo lo
  permitirán las páginas de los formularios.

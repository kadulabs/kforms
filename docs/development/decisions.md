# Decisiones

Cada una, con quién la tomó. Lo que aprobó la persona responsable, sólo ella lo cambia. Los motivos de un cambio de comportamiento
están en su [especificación](https://github.com/kadulabs/kforms/tree/main/openspec), y no aquí.

| N.º | Decisión | Por qué, y qué se descartó |
|---|---|---|
| D1 | **Las prácticas de [dev-with-agents](https://github.com/micaelgallego/dev-with-agents)**, con las opciones de `dev-with-agents.yaml`; aprobada por la persona responsable (30/12/2026) | Quien llegue tiene que poder ver por qué cambió cada cosa y qué lo comprobó |
| D2 | **El agente integra cuando pasan las comprobaciones**; aprobada por la persona responsable (30/12/2026) | Hay pruebas desde el primer cambio. Descartado: que una persona apruebe cada *pull request*. Publicar una versión con algo nuevo sí lo necesita |
| D3 | **Se desarrolla en público, con licencia Apache 2.0**; aprobada por la persona responsable (30/12/2026) | Cualquier universidad o empresa puede usarlo, cambiarlo y construir encima. No se aceptan bibliotecas con licencia GPL, AGPL o similares |
| D4 | **Una instalación por universidad**; aprobada por la persona responsable (30/12/2026) | Los datos de dos universidades no se pueden mezclar nunca, y el código es más sencillo. Descartado: un servicio para varias |
| D5 | **TypeScript en el servidor y en el navegador**; aprobada por la persona responsable (30/12/2026) | Las reglas de un formulario se ejecutan en los dos sitios y tienen que dar el mismo resultado. Descartado: Go, que gasta menos memoria y es más estable, porque habría que escribir las reglas dos veces |
| D6 | **React, como aplicación del navegador**; aprobada por la persona responsable (30/12/2026) | Lo conoce más gente y tiene mejores piezas para hacer editores. Descartado: Angular, más previsible; y generar las páginas en el servidor, que aquí no hace falta |
| D7 | **Fastify**; aprobada por la persona responsable (30/12/2026) | Comprueba lo que recibe y lo que devuelve cada ruta, y de ahí sale la descripción de la API. Descartado: Express, más conocido, pero donde todo eso se añade a mano; y Nest, con más capas y con decoradores, que Node.js no ejecuta |
| D8 | **PostgreSQL**; aprobada por la persona responsable (30/12/2026) | Guarda la definición de un formulario como documento y lo demás como tablas, y Keycloak puede usar el mismo servidor |
| D9 | **Keycloak identifica a las personas y guarda las contraseñas**; aprobada por la persona responsable (30/12/2026) | Se conecta con lo que ya tiene cada universidad, y Kadu Forms no guarda ninguna contraseña. Se acepta que cada instalación tenga un servicio más, que necesita [más de 1 GB de memoria](https://www.keycloak.org/high-availability/single-cluster/concepts-memory-and-cpu-sizing) |
| D10 | **Un grupo del inicio de sesión puede crear formularios**; aprobada por la persona responsable (30/12/2026) | Con la cuenta de la universidad podría hacerlo cualquier estudiante. Si no se configura, puede cualquiera que entre |
| D11 | **Todo lo que se lee, en castellano, y lo técnico, en inglés**; aprobada por la persona responsable (30/12/2026) | Quien lo va a evaluar, instalar y usar habla castellano. En inglés quedan el código, sus comentarios y los nombres. Descartado: la documentación en inglés, que se probó el primer día y alejaba a ese público; y mantener los dos idiomas, que es el doble de trabajo |
| D12 | **Un formulario se puede responder sin cuenta**; aprobada por la persona responsable (30/12/2026) | Es lo que se espera de un formulario. Lo decide cada formulario |
| D13 | **Las comprobaciones de la integración continua están en Python**, tomadas de la guía; del agente (30/12/2026) | Ya funcionan, no forman parte del producto y las máquinas de GitHub tienen Python. Descartado: volver a escribirlas en TypeScript |

# Propuesta

## Why

Todavía no hay código. Cada parte que llegue después necesita un servidor que responda, una página en el navegador y pruebas que se
ejecuten con cada cambio. Si esa base llega a la vez que la primera función, no se sabe cuál de las dos falla.

Es la primera pieza de la versión 0.1, según el [orden de trabajo](../../../../docs/development/architecture.md#el-orden-de-trabajo).

## What Changes

- Un servidor responde con una página a nombre de la universidad, y dice si está funcionando.
- Lo que se escribe en su registro no tiene datos de personas desde el primer día (RNF-05). Quitarlos después cuesta más.
- El nombre de la universidad es una opción de la instalación, y no parte del código (RF-ADM-01, RNF-02).
- Se comprueban los tipos, el estilo, qué parte puede usar a cuál y las licencias de las bibliotecas.

Está terminado cuando alguien clona el repositorio, lo arranca con un comando y ve la página con el nombre que ha puesto.

**Queda fuera:** los contenedores y el guion que lo instala, que son la siguiente pieza de la 0.1. La base de datos y el inicio de sesión
llegan con la primera función que los usa, en la 0.3 y en la 0.4. El logotipo y los colores de cada universidad, con la 0.7.

**Descartado:**

- *Empezar por el motor de los formularios.* Es lo más valioso, pero hasta que haya una página sólo lo puede probar quien programa.
- *Generar la página en el servidor.* Ya se descartó en la decisión D6: el editor necesita una aplicación en el navegador.

## Capabilities

### New Capabilities

- `web-access`: lo que recibe cualquiera al abrir una instalación: su página de inicio, sus errores y lo que no se guarda de quien la visita.

### Modified Capabilities

Ninguna.

## Impact

Cuatro directorios nuevos: `packages/api`, `packages/server`, `packages/web` y `e2e`. `packages/core` llega con las primeras reglas de un
formulario, en la 0.2. La integración continua tiene dos trabajos nuevos, que se saltan cuando un cambio sólo toca la documentación.

# Propuesta

## Why

Al terminar de instalar sólo sale la dirección. En producción todavía no hay ninguna cuenta, así que quien la abre no puede entrar, y tiene que buscar en la documentación por qué. En una de prueba, las personas de ejemplo tampoco se dicen. Además, sale una frase de Docker en inglés, «No stopped containers», que parece un error.

## What Changes

- **En producción dice dónde se añaden las cuentas,** con qué usuario se entra y en qué fichero está su contraseña, sin escribirla (RNF-01).
- **En una de prueba dice con quién se entra** para ver los formularios de ejemplo por dentro.
- **La frase de Docker ya no sale.** Se le pedía quitar lo que no se usa también cuando no había nada.

Está terminado cuando quien instala sabe qué hacer después sin abrir otra página.

**Descartado:** *escribir la contraseña en la pantalla.* Se queda en el historial del terminal y en los registros de quien lo ejecuta desde otro programa.

# Cómo se desarrolla Kadu Forms

La mayor parte del código la escribe un agente. Una persona, la responsable del proyecto, dice qué hace falta y decide.

| | El agente | La persona responsable |
|---|---|---|
| Qué se construye | Propone, con alternativas y medidas | Decide, por grupos de funciones |
| Código, pruebas y documentación | Los escribe | Prueba el resultado |
| *Pull requests* | Los abre, y se integran cuando pasan las comprobaciones | Lee los que quiere |
| Una versión con algo nuevo | La ensaya | Da el sí |
| Cuentas, credenciales y reglas del repositorio | Dice paso a paso qué hace falta | Lo hace |

Hablan en una sesión del agente. El resultado siempre está aquí: las incidencias dicen qué falta; las especificaciones, por qué es
así, y los *pull requests*, qué cambió. Una sesión nueva puede seguir sólo con eso.

Cuando el agente duda, toma la decisión más razonable, la escribe con su motivo y sigue. Pregunta antes de publicar, borrar datos,
gastar dinero o cambiar quién tiene acceso.

El proceso sigue la guía [dev-with-agents](https://github.com/micaelgallego/dev-with-agents). El fichero
[`dev-with-agents.yaml`](https://github.com/kadulabs/kforms/blob/main/dev-with-agents.yaml) dice qué prácticas se usan, cuáles no y
por qué.

## Riesgos aceptados

- **Nadie tiene que leer un cambio antes de integrarlo.** Deciden las comprobaciones. Lo que no prueban puede estar mal, así que
  cada cambio de comportamiento empieza con una prueba que falla.
- **El agente aún no tiene una máquina propia.** Su cuenta de GitHub sólo puede escribir en los repositorios donde está instalada,
  y no puede cambiar sus reglas ni sus secretos.

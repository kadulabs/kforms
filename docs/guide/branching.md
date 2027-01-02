# Que aparezca sólo lo que toca

Si una pregunta no es para todo el mundo, no hace falta escribir «sólo si has marcado que sí». Hay varias formas de pedir a cada persona sólo lo suyo:

| Qué quieres | Cómo se hace |
|---|---|
| Que una pregunta, un bloque o una página aparezca según lo que se ha respondido antes | [Aparece sólo si…](#que-algo-aparezca-según-una-respuesta) |
| Que la pueda responder todo el mundo, pero sólo haga falta a veces | [Obligatoria sólo si…](#que-sólo-sea-obligatoria-a-veces) |
| Que sólo se pueda elegir lo que corresponde a otra respuesta, como los edificios de un campus | [No siempre las mismas](#opciones-según-otra-respuesta) |
| Avisar a quien responde algo, o no dejarle seguir | [Un aviso](#avisar-o-no-dejar-seguir) |
| Que quien responde una cosa se salte páginas, o termine ahí | [Según la respuesta](#saltar-a-otra-página-o-terminar) |

Lo que no aparece no se pregunta, aunque sea obligatorio, y no te llega. En la tabla de respuestas y en las descargas su hueco está vacío.

En el ejemplo «Visita al observatorio», quien no va a ir termina en la primera página, y sólo elige menú quien se queda a comer:

![El editor con la pregunta «¿Vas a venir?» elegida: a la derecha, a dónde se va y qué aparece con cada respuesta, y en el centro, sobre cada cosa que no ve todo el mundo, con qué respuesta aparece](../images/branching.png)

## Que algo aparezca según una respuesta

1. Escribe primero la pregunta de la que depende. Tiene que ir antes, en la misma página o en otra.
2. Elige lo que sólo ven algunas personas: una pregunta, un bloque o una página entera.
3. A la derecha, marca **Aparece sólo si…**.
4. Elige la pregunta y di [cuándo](#de-qué-puede-depender): con qué respuestas, a partir de qué cantidad o si está sin responder.

En la página del editor sigue estando todo. Lo que no ve todo el mundo lleva encima la condición, como «Sólo si ¿Te quedas a comer? es Sí».

Si varias preguntas seguidas dependen de lo mismo, ponlas en un bloque y pon la condición en el bloque.

### De qué puede depender

| La pregunta | Cuándo aparece |
|---|---|
| Una opción, varias opciones, sí o no, valoración y recomendación | **Tiene una de estas respuestas.** Si marcas varias, basta con una |
| Número, fecha y hora | **Está entre estos límites.** Con el mínimo, «300 € o más»; con el máximo, «300 € o menos»; con los dos, entre uno y otro. Para una cantidad exacta, pon la misma en los dos |
| Aceptar un texto | **Está marcada** o **Está sin marcar** |
| Cualquiera | **Está respondida** o **Está sin responder** |

Lo que aparece cuando algo está sin responder se ve desde el principio, hasta que se responde. Si lo pones en la página siguiente, sólo lo lee quien la ha dejado en blanco.

### Con más de una condición

Pulsa **Añadir otra condición** y elige si se tienen que cumplir **Todas** o **Basta una**:

- **Todas:** «¿Por qué no hay otro más barato?», sólo si el viaje cuesta 300 € o más y se va en avión.
- **Basta una:** «Nombre de tu madre, padre o tutor», si es menor de edad o si lo pide para otra persona.

![Una pregunta que aparece con dos condiciones: que el viaje cueste 300 € o más, y que se vaya en avión](../images/conditions.png)

Si necesitas mezclarlas, reparte las condiciones entre la pregunta y su bloque: la pregunta sólo se ve si se cumplen las de los dos.

## Que sólo sea obligatoria a veces

A veces la pregunta es para todo el mundo, pero sólo hace falta con algunas respuestas:

- **Un correo o un teléfono.** El correo se puede dejar en blanco, y el teléfono es obligatorio si **Está sin responder** el correo.
- **Un motivo.** «Observaciones» se puede dejar en blanco, salvo que se pida una fecha fuera de plazo.

1. Elige la pregunta y deja **Obligatoria** sin marcar.
2. Abajo, marca **Obligatoria sólo si…**.
3. Elige [de qué depende](#de-qué-puede-depender), igual que con **Aparece sólo si…**. También se pueden juntar varias condiciones.

Quien responde ve el asterisco en cuanto le hace falta, y no antes. Si además tiene **Aparece sólo si…**, sólo es obligatoria para quien la ve.

> Si quien no la necesita no tiene nada que escribir ahí, mejor que no aparezca: se responde antes.

## Opciones según otra respuesta

Si cada campus tiene sus edificios, no hace falta una pregunta para cada campus: basta con una que sólo ofrezca los del que se ha elegido.

1. Escribe primero la pregunta de la que depende, como «¿En qué campus?». Tiene que tener respuestas para elegir: una opción, varias, sí o no, valoración o recomendación.
2. En la otra, que tiene que ser de una opción o de varias, escribe todas las opciones: los edificios de todos los campus.
3. Debajo de las opciones, marca **No siempre las mismas** y elige **Según qué pregunta**.
4. Abre cada respuesta, como **Con «Campus norte»**, y marca las opciones que se ofrecen con ella.

![Las propiedades de «¿En qué edificio?»: con «Campus norte» se ofrecen la biblioteca y los laboratorios, y con «Campus sur», la biblioteca y el aulario. «Por videoconferencia» se ofrece siempre](../images/offered.png)

- **Una misma opción puede ir con varias respuestas.** Si los dos campus tienen biblioteca, escríbela una vez y márcala en los dos.
- **La que no marcas en ninguna se ofrece siempre.** Lo dice a su lado. «Ninguna de las anteriores» y «Todas las anteriores» también salen siempre que haya alguna más.
- **Si no queda ninguna, la pregunta no aparece,** aunque sea obligatoria. Por eso, hasta que se elige el campus, no se ve la del edificio, salvo que haya una opción que se ofrezca siempre.
- **Si cambia de campus,** el edificio que había elegido se quita si no es del nuevo, y tiene que elegir otro.
- **En la hoja de cálculo** los edificios están todos en la misma columna.
- **En un cuestionario,** deja con cada respuesta alguna que sea correcta. Si no, a quien responda eso no le queda ninguna con la que acertar.

## Avisar, o no dejar seguir

Un aviso es un bloque con otro color, que dice algo a quien le afecta:

![Un formulario con dos avisos. Uno dice que desde 1.000 € hacen falta tres presupuestos. Otro, que así no se puede enviar porque las ayudas son para el personal](../images/notices.png)

1. Pulsa **Añadir bloque** donde lo quieras leer: mejor justo después de la pregunta de la que depende.
2. Escribe el título y la descripción. Di qué pasa y qué puede hacer.
3. En **Qué es**, elige **Un aviso** o **Un aviso que no deja enviar**.
4. Marca **Aparece sólo si…** y elige [de qué depende](#de-qué-puede-depender).

| | Un aviso | Un aviso que no deja enviar |
|---|---|---|
| Para qué | Algo que conviene saber: «Desde 1.000 € hacen falta tres presupuestos» | Algo que no se admite: «Estas ayudas son sólo para el personal» |
| Qué lee encima | Aviso | Así no se puede enviar |
| Qué pasa | Sigue como siempre | No pasa de esa página hasta que cambie la respuesta |

- **Puede llevar preguntas.** Un aviso de que se pide fuera de plazo puede preguntar ahí mismo por qué.
- **Uno que no deja enviar tiene que depender de algo.** Si lo viera todo el mundo, nadie podría responder, y no se puede publicar.
- **Para un solo dato, mejor un límite.** Si una fecha no puede ser antes que otra, ponlo en [la pregunta](editor.md#un-límite-que-depende-de-otra-respuesta): se explica a su lado.
- **Con tiempo máximo,** lo que haya se envía igual cuando se acaba.

## Saltar a otra página, o terminar

1. Elige la pregunta que lo decide y abre **Según la respuesta**, a la derecha.
2. Junto a cada respuesta, elige a qué página se va, o **Terminar**. Con **Seguir** se va a la siguiente.

- **Se salta al acabar la página,** al pulsar **Siguiente**. Antes se responde lo que queda en ella.
- **Sólo se puede ir hacia delante.** Quien quiera cambiar algo vuelve con **Anterior**.
- **Terminar** lleva a revisar lo respondido y enviarlo. No lo envía sin más.
- **En cada página lo decide una sola pregunta.** Tiene que ser de una opción, de sí o no, una valoración o una recomendación.

### Volver a juntar los caminos

Si unas personas van a la página 2 y otras a la 3, las primeras pasarían después a la 3. Para que no la vean, elige la página 2 y, en **Al acabar, ir a**, elige la 4.

## Qué ve quien responde

- Lo que aparece sale al momento, debajo de la pregunta de la que depende. Las que aparecen con la misma respuesta van una al lado de otra, si caben, y nada de lo que ya se veía se mueve a un lado: sólo baja. A quien usa un lector de pantalla se le dice cuántas preguntas más hay.
- En la lista de pasos sólo están sus páginas. Mientras no se sepa cuáles son, pone **Depende de lo que respondas**.
- Si cambia una respuesta y algo deja de aparecer, lo que había escrito ahí no se envía. Si vuelve a la respuesta de antes, lo encuentra como lo dejó.

Pruébalo en la [vista previa](publishing.md#probarlo) con cada respuesta: es la mejor forma de ver que nadie se queda sin una página, ni ve una que no le toca.

## Si algo no encaja

Al mover, borrar o cambiar preguntas, una condición, un salto o un límite se pueden quedar sin sentido. Se dice en el sitio, en rojo, y no se puede publicar hasta corregirlo:

| Qué pone | Qué hacer |
|---|---|
| Depende de una pregunta que está después | Mueve una de las dos, o quita la condición o el límite |
| Depende de una pregunta que ya no existe | Elige otra, o quita la condición o el límite |
| Depende de una pregunta que cambia de sitio | Las dos están en un bloque con [preguntas en orden aleatorio](editor.md#preguntas-en-orden-aleatorio). Marca **Siempre en su sitio** en la primera, o ponla en otro bloque |
| No dice con qué respuestas aparece, o es obligatoria | Marca al menos una, o escribe uno de los límites |
| Una de sus opciones no se puede elegir con ninguna respuesta | Has borrado la única respuesta con la que se ofrecía. Abre **No siempre las mismas** y márcala con otra, o bórrala |
| Se compara con una pregunta de otro tipo | [Un límite](editor.md#un-límite-que-depende-de-otra-respuesta) sólo puede depender de una pregunta del mismo tipo. Elige otra, o quita el límite |
| Nadie puede cumplir esa condición, por sus límites | El mínimo es mayor que el máximo, o pide una cantidad que la pregunta no admite. Cambia uno de los dos |
| Va a una página que está antes | Elige una de las que van después |
| No deja enviar a nadie: di con qué respuestas aparece | Es un aviso que no deja enviar y lo vería todo el mundo. Marca **Aparece sólo si…**, o que sea sólo un aviso |
| Nadie puede llegar a esta página | Todos los caminos se la saltan. Revisa los saltos de las páginas de antes |

Si borras una opción, se quitan también su salto y las condiciones que dependían de ella.

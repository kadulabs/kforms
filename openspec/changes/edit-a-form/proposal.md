# Propuesta

## Why

Hoy un formulario sólo puede salir de un fichero JSON que alguien pone en el servidor. Kadu Forms existe para que cualquier unidad de una universidad
haga los suyos sin programar, así que falta la pieza principal: crearlos y cambiarlos en el navegador.

## What Changes

- Quien puede crear formularios crea uno desde «Mis formularios», con un título, y empieza a escribirlo (RF-DIS-03, sólo en blanco).
- Un editor con las páginas y los bloques a la izquierda, la página en el centro, con las preguntas como las verá quien responda, y a la derecha las
  propiedades de lo que se elige. Todo se añade, se cambia, se duplica, se mueve y se elimina (RF-DIS-01).
- Lo que se cambia se guarda solo, se deshace y se rehace. Dos ventanas abiertas a la vez no se pisan (RF-DIS-02).
- Cada formulario propone su dirección a partir del título. Se puede cambiar, y si ya se había publicado, la antigua sigue llevando a él (RF-DIS-10).
- La ficha dice también de quién es, a quién va dirigido y con quién contactar, y lo ve quien responde (RF-DIS-11).
- «Mis formularios» dice cuáles son borradores y cuáles reciben respuestas.

Está terminado cuando una persona crea un formulario con todos los tipos de pregunta, cierra el navegador sin guardar nada a mano y, al volver, lo
encuentra como lo dejó. También sólo con el teclado.

**Queda fuera:**

- Publicar, la vista previa, y empezar con una copia o con un fichero. Van en el cambio siguiente: hasta entonces, un formulario nuevo no se puede responder.
- Que varias personas cambien el mismo formulario, y eliminarlo. No están en la primera etapa.
- Mover arrastrando. Los botones hacen lo mismo y sirven para todo el mundo. Se puede añadir después sin cambiar nada de lo demás.

**Descartado:**

- *Escribir encima de la propia página.* Obliga a que cada tipo de pregunta tenga dos versiones, la que se responde y la que se edita, y a que se parezcan.
  Con las propiedades al lado, en el centro se ve la pregunta de verdad.
- *Un editor para el móvil.* No caben a la vez la página y las propiedades. En una ventana estrecha se dice, y se pueden ver las respuestas.
- *Una biblioteca de estado o de deshacer.* El formulario es un documento que nunca se modifica, sino que se cambia por otro: guardar los anteriores es una lista.

## Capabilities

### New Capabilities

- `editing`: cómo se crea un formulario y cómo se cambia, quién puede, y qué se guarda.

### Modified Capabilities

- `my-forms`: el estado de cada formulario, y cómo se crea uno o se edita.
- `form-definition`: la ficha de un formulario y su dirección.
- `filling`: quien responde ve la ficha, y una dirección antigua lleva a la nueva.

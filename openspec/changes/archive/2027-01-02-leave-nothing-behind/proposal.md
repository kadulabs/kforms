# Propuesta

## Why

La misma revisión que miró el servidor miró también el navegador y la instalación. Lo que más importa pasa en un ordenador de muchas personas, como el de una biblioteca: después de pulsar «Salir», con el botón de volver atrás se podía leer lo último que se había abierto, y quien entraba después se encontraba en un formulario las respuestas que otra persona acababa de copiar de un envío suyo. En la instalación, la administración de las cuentas dejaba probar contraseñas sin fin.

## What Changes

- Al salir, en esa pestaña no queda nada de quien sale, y al volver atrás no se ve lo que estaba leyendo.
- Lo que alguien copia de un envío suyo para hacer otro sólo lo encuentra esa persona.
- Dentro de otra web, un documento se abre en otra pestaña, y un formulario que rellena la unidad sólo enseña un botón que lo abre aparte.
- La administración de las cuentas se protege de quien prueba contraseñas, como ya lo estaba la página de entrar.
- En producción, una contraseña nueva de Kadu Forms tiene al menos doce letras, números o signos.
- Detrás del proxy de la universidad, sólo se cree a ese proxy cuando dice quién hace cada petición. Si está en otra máquina, hay que decir su dirección con `PROXY_ADDRESS`.
- Detrás de ese proxy, al navegador también se le dice que vuelva siempre por HTTPS.

Está terminado cuando cada cosa tiene su prueba, salvo la del proxy en otra máquina, que se prueba a mano.

## Queda fuera

- Lo que alguien ha escrito en un formulario y no ha enviado sigue en ese navegador, para cuando vuelva. Con su cuenta, sólo lo ve esa persona.
- Cerrar las demás pestañas al salir. Las que siguen abiertas enseñan lo que ya enseñaban, hasta que se pulsa algo.

## Descartado

- **Pedir mayúsculas, números y signos en las contraseñas.** Lleva a contraseñas cortas que se apuntan en un papel. Una larga se recuerda mejor y cuesta más de adivinar.
- **Volver a poner lo de las contraseñas en cada arranque.** Pisaría lo que la universidad haya decidido en Keycloak.
- **Pedir al navegador que no guarde ninguna página.** Haría más lento volver atrás a todo el mundo, también a quien no ha entrado con su cuenta.

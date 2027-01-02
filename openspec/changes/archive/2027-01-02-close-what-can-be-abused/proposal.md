# Propuesta

## Why

Antes de la primera versión se ha revisado todo el código del servidor buscando por dónde alguien podría hacer daño: parar el servidor, llenarlo, escribir a mucha gente o saber lo que no le toca. Han salido catorce cosas. La más grave: una sola respuesta con cientos de miles de espacios tenía ocupado el servidor durante minutos, y mientras tanto no atendía a nadie. Ninguna se ha usado contra nadie, porque todavía no hay ninguna versión publicada.

## What Changes

- Ninguna respuesta, por larga o rara que sea, tarda más de un momento en comprobarse.
- En un formulario anónimo, cuántas personas han respondido se dice de tres en tres, y recordárselo a alguien no dice si había respondido.
- De uno anónimo a otro formulario no se lleva nada, y de uno sin cuenta a uno con ella no se lleva el número.
- El máximo de correos al día se cuenta por persona, aparte de los formularios: no se recupera al borrar uno, ni al quitar a alguien y volver a invitarlo.
- Los límites de envíos cuentan a cada persona por separado si ha entrado con su cuenta, y a un formulario sólo le cuenta lo que se guarda.
- Lo que llega de quien no puede hacer algo se rechaza sin leerlo.
- Quien prepara un formulario que va después de otro sólo lee las preguntas del otro, si no lo gestiona.
- En los resultados publicados tampoco se dice cuántas personas han elegido una opción si han sido casi todas.
- Otras más pequeñas: un segundo intento con tiempo máximo a la vez que se envía el primero, las plazas que lee quien ve sólo algunas respuestas, las fórmulas en medio de un `.csv`, y cuánto se sube en un día.

Está terminado cuando cada una tiene una prueba que fallaba antes, salvo las que dependen del tiempo.

## Queda fuera

- Lo que ha salido del navegador y de la instalación, que va en otro cambio.
- Un ataque desde miles de redes a la vez, que tiene que parar la red de la universidad.

## Descartado

- **Decir la hora de cada respuesta anónima sólo con el día.** Por sí sola no señala a nadie, y la hora sirve para saber si algo ha fallado.
- **Un límite de direcciones que no existen desde cada red.** Un cartel con la dirección mal escrita dejaría sin servicio a un campus. Una dirección corta más larga consigue lo mismo.
- **Un límite de lo que ocupan en total los ficheros sin enviar.** Quien lo llenara dejaría a todo el mundo sin poder adjuntar.

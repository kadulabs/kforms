# Propuesta

## Why

En una solicitud casi siempre se pide un DNI, un teléfono o una cuenta para el pago. Ahora hay que pedirlos en una pregunta de texto, que admite cualquier cosa: cada persona los escribe a su manera, y el número que está mal se descubre semanas después, al hacer el pago. Además se tratan como un texto cualquiera, aunque digan quién es alguien.

## What Changes

- **Cinco tipos de pregunta nuevos** (RF-CAM-01 y RF-CAM-09): teléfono, página web, DNI o NIE, código postal y cuenta bancaria.
- **Se comprueban de verdad, y no sólo su formato:** la letra del documento y los dos dígitos de control del IBAN. Si algo no cuadra se dice en el momento.
- **Se escriben como cada cual quiera,** con espacios, puntos, guiones o en minúsculas, y se guardan siempre igual. Al leerlos, el teléfono y el IBAN van en grupos.
- **Al DNI o NIE se le puede añadir el pasaporte,** para quien no tiene ninguno de los dos.
- **Ni se proyectan ni se publican,** como los correos y los ficheros, y al publicar cuentan como datos de una persona.
- **Al empezar con un documento de Word o un PDF,** «DNI», «Teléfono», «Código postal», «IBAN» y «Página web» se convierten en estas preguntas.
- **Los ejemplos y las plantillas** las usan donde hacían falta.

Está terminado cuando alguien pide una cuenta bancaria, quien responde se equivoca en una cifra y lo sabe antes de enviar.

**Queda fuera:** el documento y el código postal de otros países, que serán una propiedad de la pregunta; el NIF de una empresa, que se pide con un texto; y saber si el documento es de quien responde.

**Descartado:** *una propiedad «Formato» en la pregunta de texto,* que es donde nadie la busca, y cambiarla dejaría sin sentido lo ya respondido. *Que quien crea el formulario escriba una expresión para comprobarlo,* que casi nadie sabe escribir, y no puede calcular una letra. *Ir poniendo los espacios mientras se escribe,* que mueve el cursor y estropea lo que se pega.

# distribution Specification

## Purpose

Cómo llega un formulario a quien tiene que responderlo: su dirección, un código QR, una hoja en blanco, un enlace con respuestas ya puestas o la página de otra web. Compartir las respuestas con otras personas está en `sharing`.

## Requirements

### Requirement: Compartir un formulario publicado

Quien creó un formulario debe (MUST) poder copiar su dirección en una página que dice también quién va a poder responder. Un formulario que no se ha publicado nunca no se debe (MUST NOT) poder compartir.

#### Scenario: Un borrador

- **GIVEN** un formulario que no se ha publicado
- **WHEN** quien lo creó abre «Compartir»
- **THEN** lee que antes hay que publicarlo, y puede hacerlo o elegir cuándo se abre

#### Scenario: Todavía no se ha abierto

- **GIVEN** un formulario publicado que se abre dentro de una semana
- **WHEN** quien lo creó abre «Compartir»
- **THEN** puede compartirlo, y lee qué verá hasta entonces quien entre

#### Scenario: Quien sólo ve las respuestas

- **GIVEN** una persona con la que se han compartido las respuestas
- **WHEN** abre el formulario
- **THEN** no tiene la pestaña «Compartir»

### Requirement: Dirección corta

Quien creó un formulario debe (MUST) poder pedir una dirección corta, que lleve al formulario aunque después cambie la otra. No debe (MUST NOT) cambiar nunca, llevar signos que se confundan al leerlos, ni encontrarse probando otras.

#### Scenario: Se dicta en clase

- **GIVEN** un formulario con dirección corta
- **WHEN** alguien la escribe en su navegador
- **THEN** llega al formulario

#### Scenario: Se pide dos veces

- **GIVEN** un formulario que ya tiene dirección corta
- **WHEN** se vuelve a pedir en otra ventana
- **THEN** es la misma

### Requirement: Código QR

Quien creó un formulario debe (MUST) poder descargar un código QR que lleve a su dirección, como imagen para un documento y para imprenta. Debe (MUST) ser siempre el mismo mientras no cambie la dirección.

#### Scenario: Se pide después la dirección corta

- **GIVEN** un cartel impreso con el código
- **WHEN** quien creó el formulario pide una dirección corta
- **THEN** el código de la página sigue siendo el del cartel

### Requirement: Un enlace con respuestas

Quien creó un formulario debe (MUST) poder hacer un enlace que lleve respondidas las preguntas que elija, menos las de adjuntar un fichero, las tablas, las que se calculan y las de aceptar un texto. Las respuestas no deben (MUST NOT) llegar al servidor al abrirlo. Antes de copiarlo se debe (MUST) avisar de
que lo que lleva se puede leer.

#### Scenario: Uno para cada sitio

- **GIVEN** un formulario que pregunta en qué mostrador se está
- **WHEN** quien lo creó añade esa pregunta y elige «Norte»
- **THEN** tiene un enlace y un código QR con el mostrador ya puesto

#### Scenario: No cabe en un código

- **GIVEN** un enlace con un texto de varias páginas
- **WHEN** quien creó el formulario busca su código QR
- **THEN** lee que es demasiado largo, y puede copiar el enlace

### Requirement: Dentro de otra web

Un formulario se debe (MUST) poder responder dentro de una página de otra web. Ninguna otra página de Kadu Forms se debe (MUST NOT) poder enseñar así.

#### Scenario: En la web de un departamento

- **GIVEN** una página que lleva el código que da «Compartir»
- **WHEN** alguien responde el formulario y lo envía
- **THEN** ve su número sin salir de esa página

#### Scenario: De quién es

- **WHEN** alguien ve el formulario dentro de otra web
- **THEN** lee el nombre de la universidad, y que es ella quien recibe lo que responda

#### Scenario: Pide la cuenta

- **GIVEN** un formulario que sólo se responde con la cuenta
- **WHEN** alguien lo ve dentro de otra web
- **THEN** ve de qué es y un botón que lo abre en otra pestaña, y no se le pide la contraseña

#### Scenario: Otra página

- **WHEN** otra web intenta enseñar «Mis formularios» en un marco
- **THEN** el navegador no la enseña

#### Scenario: Se elige la muestra

- **WHEN** quien creó el formulario abre «Cómo queda»
- **THEN** ve el formulario, y no puede enviar desde ahí una respuesta de verdad

#### Scenario: Lo demás se abre aparte

- **GIVEN** un formulario que da un documento a quien lo envía
- **WHEN** alguien lo envía dentro de otra web y pulsa el documento
- **THEN** se abre en otra pestaña

#### Scenario: Lo que rellena la unidad

- **GIVEN** un formulario que nadie responde, porque la unidad escribe uno para cada persona
- **WHEN** alguien lo ve dentro de otra web
- **THEN** ve de qué es y un botón que lo abre en otra pestaña, y nada de lo que es para ella

### Requirement: Imprimir el formulario en blanco

Quien creó un formulario publicado debe (MUST) poder imprimirlo entero, en cualquiera de sus idiomas y con sitio para responder a mano. Las preguntas deben (MUST) ir numeradas. Debe (MUST) decir cuáles hay que contestar, y cuántas opciones se pueden marcar en cada una.

#### Scenario: Una encuesta para repartir en papel

- **GIVEN** un formulario publicado con preguntas de varios tipos
- **WHEN** quien lo creó pulsa «Imprimir en blanco»
- **THEN** ve todas sus preguntas con líneas para escribir y marcas para elegir, y lo puede imprimir o guardar en PDF

#### Scenario: Está traducido

- **WHEN** elige otro de los idiomas del formulario
- **THEN** la hoja sale en ese idioma, también lo que añade Kadu Forms

#### Scenario: Un borrador que no se imprime

- **GIVEN** un formulario que no se ha publicado nunca
- **WHEN** alguien abre la dirección de su hoja
- **THEN** lee que antes hay que publicarlo

#### Scenario: Se responde con la cuenta

- **GIVEN** un formulario que pide la cuenta para responder
- **WHEN** quien lo creó va a imprimirlo
- **THEN** lee que no podrá copiar las respuestas de otra persona en su nombre

### Requirement: Decir en papel lo que en la pantalla pasa solo

Cuando una página, un bloque o una pregunta dependen de lo que se ha respondido, la hoja debe (MUST) decir de qué, con el número de cada pregunta. Al final de una página debe (MUST) decir en qué pregunta se sigue, si no es en la siguiente. Los límites de una respuesta deben (MUST) estar escritos junto a la pregunta.

#### Scenario: Una pregunta que no es para todos

- **GIVEN** una pregunta que sólo aparece con una respuesta de la 6
- **WHEN** se imprime
- **THEN** encima pone que se responda sólo si en la 6 se ha marcado esa respuesta

#### Scenario: Una respuesta que lleva a otra página

- **GIVEN** una pregunta con una respuesta que lleva a otra página y otra que termina el formulario
- **WHEN** se imprime
- **THEN** al final de su página pone a qué pregunta se pasa con la primera, y que con la segunda no hace falta seguir

#### Scenario: Un fichero o un vídeo

- **WHEN** se imprime una pregunta en la que se adjunta un fichero, o que lleva un vídeo
- **THEN** pone que el fichero se adjunte a las hojas con el número de la pregunta, y dónde se puede ver el vídeo y qué se dice en él

#### Scenario: Una pregunta con dos condiciones

- **GIVEN** una pregunta que aparece si en la 1 se ha puesto 300 € o más y en la 2 se ha marcado «En avión»
- **WHEN** se imprime
- **THEN** encima se leen las dos cosas, con el número de cada pregunta

#### Scenario: Un límite que es otra respuesta

- **GIVEN** un día que tiene que ser como tarde 15 días antes que el de la 3
- **WHEN** se imprime
- **THEN** junto a la pregunta se lee, con el número de la otra

### Requirement: Compartirlo como plantilla

Quien creó un formulario publicado debe (MUST) poder crear un enlace para que otras personas se hagan una copia, y poder anularlo. Quien abre el enlace tiene que entrar con su cuenta, y entonces ve quién lo comparte y prueba el
formulario sin que nada se envíe. Un enlace anulado no debe (MUST NOT) volver a valer.

#### Scenario: Sin permiso para crear formularios

- **WHEN** abre el enlace alguien que no puede crear formularios
- **THEN** ve el formulario y lo puede probar
- **AND** lee que no puede hacerse una copia, y a quién pedir permiso

#### Scenario: Anular el enlace

- **GIVEN** un enlace de plantilla con el que ya se han hecho dos copias
- **WHEN** quien creó el formulario lo anula
- **THEN** quien lo abra lee que ya no vale
- **AND** las dos copias siguen igual
- **AND** si se crea otro enlace, el primero sigue sin valer

#### Scenario: En la papelera

- **WHEN** se elimina un formulario que tiene un enlace de plantilla
- **THEN** el enlace deja de valer, y vuelve a hacerlo si el formulario se recupera

### Requirement: Qué tiene la copia de una plantilla

Se debe (MUST) copiar lo que está publicado, también si el formulario está cerrado. No se deben (MUST NOT) copiar las respuestas, las personas ni los ajustes, salvo que no lo responda nadie. Donde ponía quién es responsable y cómo contactar debe (MUST) quedar señalado que falta escribirlo.

#### Scenario: Hacerse una copia

- **GIVEN** el enlace de plantilla de un formulario de otra persona, con 40 respuestas
- **WHEN** alguien que puede crear formularios lo abre, le pone otro título y se hace su copia
- **THEN** llega al editor con las mismas páginas y preguntas, sin ninguna respuesta
- **AND** en el contacto pone «[tu correo]»
- **AND** lo que cambie en su copia no cambia el original

### Requirement: En papel, cuándo es obligatoria

La hoja debe (MUST) decir con qué respuestas es obligatoria cada pregunta que no lo es siempre, con el número de la otra.

#### Scenario: Un teléfono en la hoja

- **GIVEN** un teléfono que es obligatorio si el correo, que es la pregunta 2, está en blanco
- **WHEN** alguien imprime el formulario
- **THEN** junto al teléfono lee «Es obligatoria si has dejado en blanco la 2.»

### Requirement: Un aviso en papel

La hoja debe (MUST) decir de cada aviso lo que es, y para quién. Si no tiene preguntas, debe (MUST) pedir que se lea, y no que se responda.

#### Scenario: Un aviso en la hoja

- **GIVEN** un aviso sin preguntas que aparece si el viaje cuesta 1.000 € o más, que es la pregunta 2
- **WHEN** alguien imprime el formulario
- **THEN** lee «Lee esto sólo si en la 2 has puesto 1.000 € o más.»

### Requirement: En papel, qué se puede marcar

Si las opciones de una pregunta dependen de otra, la hoja debe (MUST) juntar las que se ofrecen con las mismas respuestas y decir con cuáles, con el número de la otra pregunta.

#### Scenario: Los edificios en la hoja

- **GIVEN** una pregunta de edificio que depende del campus, que es la pregunta 1
- **WHEN** alguien imprime el formulario
- **THEN** sobre los edificios del norte lee «Si en la 1 has marcado «Campus norte»:»

### Requirement: En papel, lo que se calcula

Junto a una pregunta que se calcula, la hoja debe (MUST) decir que se puede dejar en blanco. Un enlace con respuestas ya puestas no debe (MUST NOT) ofrecer esa pregunta.

#### Scenario: El importe en la hoja

- **GIVEN** un formulario con un importe que se calcula
- **WHEN** alguien lo imprime
- **THEN** junto al importe lee «Se calcula con lo demás: la puedes dejar en blanco»

### Requirement: Una tabla en papel

En la hoja en blanco, una tabla debe (MUST) tener filas para escribir a mano, y decir cuántas se pueden rellenar, qué opciones hay en cada columna y qué hacer si faltan filas.

#### Scenario: Hasta veinte gastos

- **GIVEN** una tabla con un máximo de veinte filas
- **WHEN** alguien imprime el formulario en blanco
- **THEN** hay seis filas, y lee que puede rellenar veinte y que siga en otra hoja si le faltan

### Requirement: Los documentos, en el papel

El formulario en blanco debe (MUST) decir qué documentos da cada pregunta y cada bloque, y que están en la página del formulario.

#### Scenario: Una hoja con un modelo

- **GIVEN** una pregunta que da un modelo para descargar
- **WHEN** alguien imprime el formulario en blanco
- **THEN** debajo de la pregunta pone cuál es, y dónde está

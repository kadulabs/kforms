# submissions Specification

## Purpose

Cómo lee, busca, ordena, abre y descarga las respuestas de un formulario quien puede verlas, y quién puede.

## Requirements

### Requirement: Las respuestas de un formulario

Quien puede ver un formulario debe (MUST) ver sus respuestas en una tabla: una fila por respuesta, con su número, su fecha y una columna por pregunta. Al
principio, las más recientes primero. Se ven de cincuenta en cincuenta.

#### Scenario: Las últimas

- **GIVEN** un formulario con 60 respuestas
- **WHEN** quien lo creó abre sus respuestas
- **THEN** ve las 50 más recientes y cuántas hay en total
- **AND** en la página siguiente están las otras 10

#### Scenario: Una pregunta que ya no está

- **GIVEN** un formulario que ha tenido otra versión, con una pregunta que se quitó
- **WHEN** alguien ve sus respuestas
- **THEN** esa pregunta tiene su columna, después de las actuales
- **AND** cada respuesta se lee como se respondió

#### Scenario: Ninguna todavía

- **WHEN** alguien abre las respuestas de un formulario que no tiene ninguna
- **THEN** la página lo dice, y enseña la dirección para compartirla

#### Scenario: En un móvil

- **WHEN** la página se abre en una ventana de 320 píxeles
- **THEN** cada respuesta se ve con su número, su fecha y lo primero que se respondió, sin desplazarse hacia los lados

### Requirement: Buscar y ordenar

Se debe (MUST) poder buscar en todas las respuestas, y ordenarlas por cualquier columna en los dos sentidos. Buscar no debe (MUST NOT) distinguir mayúsculas
ni acentos. Un número o una fecha se ordenan por lo que valen. Lo que se queda sin responder va siempre al final.

#### Scenario: Varias palabras

- **WHEN** alguien busca «garcia biblioteca»
- **THEN** quedan las respuestas que tienen las dos palabras, aunque sean de preguntas distintas, y también si pone «García»

#### Scenario: Una pregunta con números

- **WHEN** alguien ordena por una pregunta donde se ha respondido 9, 100 y nada
- **THEN** el orden es 9, 100 y sin responder, y al revés es 100, 9 y sin responder

#### Scenario: Nada encontrado

- **WHEN** lo que se busca no está en ninguna respuesta
- **THEN** la página lo dice, y deja quitar la búsqueda

### Requirement: Abrir una respuesta

Se debe (MUST) poder abrir una respuesta y verla entera, con las preguntas de la versión que se respondió. Se debe (MUST) poder pasar a la anterior y a la
siguiente de lo que se estaba viendo, e imprimirla.

#### Scenario: Desde una búsqueda

- **GIVEN** una búsqueda con siete resultados
- **WHEN** alguien abre el segundo
- **THEN** ve que es el 2 de 7, puede ir al 1 y al 3, y volver a la búsqueda

### Requirement: Descargar las respuestas

Las respuestas se deben (MUST) poder descargar en hoja de cálculo, CSV y JSON. Si hay una búsqueda, sólo las encontradas, y en el mismo orden. Lo que ha
escrito quien responde no se debe (MUST NOT) poder ejecutar como una fórmula.

#### Scenario: Una hoja de cálculo

- **WHEN** alguien descarga la hoja de cálculo
- **THEN** tiene una fila por respuesta y una columna por pregunta, con los números como números y las fechas como fechas

#### Scenario: Una fórmula en una respuesta

- **GIVEN** una respuesta que empieza por el signo igual
- **WHEN** se descarga y se abre con un programa de hojas de cálculo
- **THEN** se ve lo que se escribió, y no se calcula nada

#### Scenario: Una fórmula en medio

- **GIVEN** una respuesta con un punto y coma y detrás un signo igual
- **WHEN** se descarga el CSV y se abre con un programa que separa las columnas por puntos y comas
- **THEN** no se calcula nada

### Requirement: Quién ve las respuestas

Las respuestas de un formulario sólo las debe (MUST) ver quien lo creó y con quien se hayan compartido. Se debe (MUST) comprobar en cada petición.

#### Scenario: De otra persona

- **WHEN** alguien abre la dirección de las respuestas de un formulario que no puede ver
- **THEN** no recibe ninguna, y la página dice con qué cuenta ha entrado y a quién pedírselo

#### Scenario: Uno que no existe

- **WHEN** alguien abre las respuestas de un formulario que no existe
- **THEN** recibe lo mismo que si no lo pudiera ver

### Requirement: Quién ha enviado cada respuesta

Si una respuesta tiene quién la ha enviado, su nombre y su correo se deben (MUST) ver en la tabla, al abrirla y en lo que se descarga, y se debe (MUST) poder
buscar y ordenar por ellos. Si ninguna lo tiene, no se debe (MUST NOT) enseñar ese hueco.

#### Scenario: Buscar a una persona

- **GIVEN** un formulario que pide la cuenta, con veinte respuestas
- **WHEN** quien lo creó busca el nombre de una persona
- **THEN** queda la respuesta que envió, aunque su nombre no esté en ninguna pregunta

#### Scenario: Un formulario abierto a cualquiera

- **WHEN** alguien ve las respuestas de un formulario que no pide la cuenta
- **THEN** la tabla no tiene columnas de nombre ni de correo

### Requirement: Saber qué respuestas han cambiado

Quien puede ver las respuestas debe (MUST) leer siempre lo último que se ha enviado y ver cuáles se han cambiado y cuándo, en la tabla, en cada respuesta y en las
descargas.

#### Scenario: Una respuesta cambiada

- **GIVEN** un formulario con tres respuestas, y una se ha cambiado hoy
- **WHEN** alguien abre la tabla
- **THEN** hay una columna **Cambiada**, con la fecha en esa respuesta y sin nada en las otras
- **AND** puede ordenar por ella

#### Scenario: Ninguna ha cambiado

- **WHEN** alguien abre la tabla de un formulario en el que nadie ha cambiado nada
- **THEN** no hay columna **Cambiada**

### Requirement: Saber a quién se le acabó el tiempo

Quien abre una respuesta debe (MUST) leer si se envió porque se había acabado el tiempo: puede que le falten preguntas obligatorias.

#### Scenario: Una respuesta incompleta

- **GIVEN** una respuesta que se envió al acabarse el tiempo, sin una pregunta obligatoria
- **WHEN** quien gestiona el formulario la abre
- **THEN** lee que se acabó el tiempo, y esa pregunta sale sin responder

### Requirement: Las valoraciones, como números

Las valoraciones y las recomendaciones se deben (MUST) poder ordenar y descargar como números. Al abrir una respuesta se debe (MUST) ver también qué significa cada extremo.

#### Scenario: Hace la media en una hoja de cálculo

- **WHEN** alguien descarga las respuestas y abre el fichero con una hoja de cálculo
- **THEN** en la columna de la valoración hay números, y puede hacer la media

#### Scenario: Abre una respuesta

- **GIVEN** una valoración de cinco niveles en la que el 5 es «Muy buena»
- **WHEN** abre una respuesta en la que se marcó el 4
- **THEN** ve «4 de 5», y que 5 es «Muy buena»

### Requirement: Una columna por cada fila

En la tabla y en las descargas, cada fila de una escala debe (MUST) ser una columna, que se puede ordenar como las demás.

#### Scenario: Se quitó una fila

- **GIVEN** una fila que estaba en la primera versión y ya no está en la segunda
- **WHEN** alguien abre la tabla
- **THEN** su columna sigue ahí, después de las que hay ahora, con lo que se respondió

### Requirement: Descargar todos los ficheros

Quien ve las respuestas debe (MUST) poder descargar a la vez todos los ficheros adjuntos, o sólo los de las respuestas encontradas, y debe (MUST) ver antes cuánto ocupan. Se debe (MUST) saber de qué
respuesta y de qué pregunta es cada uno.

#### Scenario: Descarga los de todas

- **GIVEN** un formulario con respuestas que llevan ficheros
- **WHEN** alguien pulsa **Descargar** y **Los ficheros**
- **THEN** recibe un `.zip` con una carpeta por respuesta, que tiene su número por nombre
- **AND** cada fichero lleva delante el nombre de su pregunta

#### Scenario: Ha buscado antes

- **GIVEN** una búsqueda que encuentra dos respuestas
- **WHEN** alguien descarga los ficheros
- **THEN** sólo recibe los de esas dos

#### Scenario: Dos ficheros con el mismo nombre

- **GIVEN** una respuesta con `Carta.pdf` y `carta.pdf` en la misma pregunta
- **WHEN** alguien descarga los ficheros
- **THEN** están los dos, y uno lleva un número detrás

#### Scenario: Nadie ha adjuntado nada

- **GIVEN** un formulario sin ningún fichero en sus respuestas
- **WHEN** alguien pulsa **Descargar**
- **THEN** no se le ofrece el `.zip`

### Requirement: Saber en qué idioma se respondió

Quien ve las respuestas de un formulario en varios idiomas debe (MUST) verlas todas juntas, con las preguntas en el idioma en que se escribió, y debe (MUST) saber en cuál respondió cada persona: en la tabla, al abrir la respuesta y en las descargas.

#### Scenario: Una en inglés y otra en castellano

- **GIVEN** un formulario que una persona ha respondido en castellano y otra en inglés, con la misma opción
- **WHEN** quien lo creó abre las respuestas
- **THEN** las dos dicen lo mismo en esa columna, y en **Idioma** pone castellano e inglés

#### Scenario: Ninguna dice el idioma

- **GIVEN** un formulario en un solo idioma
- **WHEN** quien lo creó abre las respuestas
- **THEN** no hay ninguna columna de idioma

### Requirement: Saber cuánto se ha tardado en responder

De cada respuesta se debe (MUST) guardar cuándo se empezó. Al abrirla se debe (MUST) leer cuánto se tardó, y las descargas deben (MUST) decir cuándo se empezó. Si no se sabe, no se
debe (MUST NOT) poner nada en su lugar.

#### Scenario: Seis minutos

- **GIVEN** alguien que ha enviado su respuesta seis minutos después de abrir el formulario
- **WHEN** se abre esa respuesta
- **THEN** pone que tardó 6 minutos

#### Scenario: Con tiempo máximo

- **GIVEN** un formulario con tiempo máximo
- **WHEN** se abre una de sus respuestas
- **THEN** se cuenta desde que se pulsó «Empezar»

#### Scenario: Cuándo se empezaron, en una descarga

- **WHEN** se descargan las respuestas
- **THEN** hay una columna con cuándo se empezó cada una

### Requirement: Descargar los ficheros de una pregunta

Se deben (MUST) poder descargar a la vez los ficheros de una sola pregunta, de todas las respuestas.

#### Scenario: Dos preguntas que piden ficheros

- **GIVEN** un formulario que pide una carta y unas fotos
- **WHEN** alguien descarga los de la carta desde el resumen
- **THEN** en el `.zip` están las cartas de todo el mundo, y ninguna foto

### Requirement: Eliminar una respuesta

Quien creó el formulario debe (MUST) poder eliminar una respuesta, después de confirmarlo. Con ella se deben (MUST) borrar sus ficheros, y no debe (MUST NOT) quedar nada de lo que ponía. Quien sólo ve las respuestas no debe
(MUST NOT) poder eliminarlas.

#### Scenario: Una de prueba

- **GIVEN** un formulario con dos respuestas, y una es de prueba
- **WHEN** quien lo creó la abre, pulsa «Eliminar» y lo confirma
- **THEN** vuelve a la tabla, donde queda la otra
- **AND** lee qué número se ha eliminado

#### Scenario: Se arrepiente

- **WHEN** quien lo creó pulsa «Eliminar», y después «Cancelar» o la tecla Escape
- **THEN** la respuesta sigue ahí

#### Scenario: Una por persona

- **GIVEN** un formulario que admite una respuesta por persona, y alguien que ya ha respondido con su nombre
- **WHEN** se elimina su respuesta
- **THEN** esa persona puede volver a responder

#### Scenario: Una por persona, y anónimo

- **GIVEN** un formulario anónimo que admite una respuesta por persona
- **WHEN** alguien va a eliminar una
- **THEN** lee que quien la envió no podrá volver a responder, porque no se sabe quién es

### Requirement: Eliminar todas las respuestas

Quien creó el formulario debe (MUST) poder eliminarlas todas a la vez, escribiendo cuántas son. No se debe (MUST NOT) eliminar ninguna que no se le haya contado. El formulario y sus ajustes deben (MUST) quedarse como estaban.

#### Scenario: Empieza otro curso

- **GIVEN** un formulario con 128 respuestas
- **WHEN** quien lo creó va a Ajustes, pulsa «Eliminar las 128 respuestas» y escribe 128
- **THEN** no queda ninguna, y el formulario sigue recibiendo respuestas

#### Scenario: Escribe otro número

- **WHEN** quien lo creó escribe un número que no es el de respuestas
- **THEN** no se elimina ninguna, y lee cuál tiene que escribir

#### Scenario: Llegan otras mientras lo decide

- **GIVEN** quien lo creó, que ha escrito 128 y todavía no ha pulsado
- **WHEN** llegan tres respuestas más, y después pulsa
- **THEN** no se elimina ninguna, y lee que han llegado tres más
- **AND** para eliminarlas tiene que escribir 131

### Requirement: Saber quién ha eliminado respuestas

Quien puede editar el formulario debe (MUST) poder ver quién ha eliminado respuestas o dudas, cuándo y cuántas, con su número si fue una respuesta. No debe (MUST NOT) quedar apuntado qué ponía ni quién la había enviado.

#### Scenario: Falta una

- **GIVEN** un formulario del que se eliminó una respuesta hace un mes
- **WHEN** quien lo puede editar abre Ajustes
- **THEN** lee quién la eliminó, qué día y qué número tenía

#### Scenario: Una duda

- **GIVEN** un formulario del que se eliminó una duda
- **WHEN** alguien que lo puede editar abre «Ajustes»
- **THEN** lee quién eliminó una duda y qué día, y no qué preguntaba ni quién

### Requirement: Descargar lo corregido en un cuestionario

Las respuestas que se descargan de un cuestionario deben (MUST) llevar la nota de cada persona, la nota máxima, los puntos de cada pregunta y los comentarios. Una nota a la que le falta algo por
corregir debe (MUST) ir en blanco. No debe (MUST NOT) decir quién ha corregido.

#### Scenario: Pasa las notas a un acta

- **GIVEN** un cuestionario con todas las notas terminadas
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** cada fila tiene la nota como un número, y detrás de cada pregunta, sus puntos

#### Scenario: Una nota a medias

- **GIVEN** una persona a la que le falta una pregunta por corregir
- **WHEN** alguien descarga las respuestas
- **THEN** su nota está en blanco y su estado es «Por corregir»
- **AND** los puntos de las demás preguntas están en su sitio

#### Scenario: Un comentario que parece una fórmula

- **GIVEN** un comentario que empieza por `=`
- **WHEN** alguien descarga las respuestas y las abre con una hoja de cálculo
- **THEN** es un texto, y no se calcula nada

#### Scenario: Un formulario que no es un cuestionario

- **WHEN** alguien descarga sus respuestas
- **THEN** no hay ninguna columna de notas ni de puntos

### Requirement: Descargar cantidades y horas

En una descarga, un número que es de algo se debe (MUST) dar como un número, y de qué es se debe (MUST) leer en el título de su columna. En la hoja de cálculo, una hora se debe (MUST) dar como una hora.

#### Scenario: Una columna de importes

- **GIVEN** una pregunta «El viaje», en euros
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** la columna se llama «El viaje (€)», y se puede sumar

#### Scenario: Una columna de horas

- **GIVEN** una pregunta de hora
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** se puede ordenar por ella, de la primera a la última del día

### Requirement: Saber qué texto se aceptó

Al abrir una respuesta se debe (MUST) leer el texto que aceptó esa persona, que es el de la versión que respondió.

#### Scenario: Las bases han cambiado después

- **GIVEN** una respuesta enviada con unas bases, y otras publicadas más tarde
- **WHEN** alguien abre esa respuesta
- **THEN** lee las que se aceptaron, y no las de ahora

### Requirement: Ver lo que se había calculado

Al abrir una respuesta, si alguien cambió lo que se proponía, debajo se debe (MUST) leer lo calculado. En `.xlsx` y en `.csv`, detrás de una pregunta que se propone debe (MUST) haber una columna con lo calculado en cada respuesta. Debe (MUST) ser lo que salía con la versión que se respondió y el día en que se envió.

#### Scenario: Abrir una respuesta cambiada

- **GIVEN** alguien que puso 200 € donde se proponían 181,50 €
- **WHEN** quien la recibe la abre
- **THEN** lee 200 € y, debajo, «Calculado: 181,50 €»

#### Scenario: Comparar en la hoja de cálculo

- **GIVEN** un formulario con un importe que se propone
- **WHEN** alguien descarga las respuestas en `.csv`
- **THEN** detrás de «Importe (€)» está «Calculado: Importe (€)»

### Requirement: Leer una tabla

Al abrir una respuesta, una tabla se debe (MUST) leer como una tabla, sin las filas que se dejaron en blanco. En la lista de respuestas y en las descargas debe (MUST) ir en una sola columna, con el nombre de cada dato.

#### Scenario: Descargar los gastos

- **GIVEN** una respuesta con dos gastos, uno de ellos sin fecha
- **WHEN** quien ve las respuestas las descarga
- **THEN** en una casilla están los dos, cada dato con su nombre, y en el segundo no se habla de la fecha

### Requirement: Las filas de una tabla en su propia hoja

La hoja de cálculo debe (MUST) tener una hoja más por cada tabla del formulario, con una línea por cada fila y el número de la respuesta a la que pertenece. Un número, una fecha y una hora se deben (MUST) dar como lo que son. Si las columnas de la tabla han cambiado, deben (MUST) estar todas.

#### Scenario: Sumar los gastos de hotel

- **GIVEN** dos respuestas, una con un tren y un hotel, y otra con un hotel
- **WHEN** quien ve las respuestas abre la hoja de cálculo por la hoja de los gastos
- **THEN** hay tres líneas, con el número de su respuesta, y los importes de los hoteles se pueden filtrar y sumar

#### Scenario: Una columna que ya no se pide

- **GIVEN** una respuesta con la fecha de cada gasto
- **WHEN** se publica otra versión sin esa columna, y alguien descarga la hoja de cálculo
- **THEN** la fecha sigue ahí, en la última columna

#### Scenario: Dos tablas que se llaman igual

- **GIVEN** un formulario con dos tablas que se llaman «¿Qué gastos?»
- **WHEN** alguien descarga la hoja de cálculo
- **THEN** una hoja se llama «Qué gastos» y la otra «Qué gastos (2)»

### Requirement: Descargar en qué está cada solicitud

En las descargas de una solicitud debe (MUST) ir el estado de cada una, desde cuándo está en él y lo último que se ha escrito. En la de datos para programas deben (MUST) ir todos los cambios, sin decir quién los hizo.

#### Scenario: Las ayudas aceptadas

- **GIVEN** una solicitud de ayudas con varias resueltas
- **WHEN** alguien la descarga en una hoja de cálculo
- **THEN** filtra por la columna «Estado», y se queda con las aceptadas

### Requirement: Notas internas

Quien ve las respuestas debe (MUST) poder escribir notas en cada una, y leer las de las demás personas con quién las escribió y cuándo. No las debe (MUST NOT) leer quien la envió, ni recibir ningún aviso. En la tabla se debe (MUST) saber cuáles tienen alguna.

#### Scenario: Dos personas en la misma unidad

- **GIVEN** una respuesta en la que alguien ha apuntado que ya ha llamado
- **WHEN** otra persona que ve las respuestas la abre
- **THEN** lee la nota, quién la escribió y cuándo

#### Scenario: Quien la envió

- **GIVEN** una solicitud con notas
- **WHEN** quien la envió la abre en «Mis envíos» o con su enlace
- **THEN** no hay nada que diga que las tiene

#### Scenario: Pasar a otra con una nota a medias

- **GIVEN** alguien que ha empezado una nota y pasa a otra respuesta
- **WHEN** vuelve a la primera
- **THEN** sigue teniendo lo que había escrito

### Requirement: Quitar una nota

Una nota no se puede cambiar. La debe (MUST) poder quitar quien la escribió, y también la persona de la que es el formulario, después de confirmarlo. Con la respuesta se deben (MUST) eliminar sus notas.

#### Scenario: En la respuesta que no era

- **GIVEN** alguien que ha escrito una nota en otra respuesta por error
- **WHEN** pulsa «Quitar» y lo confirma
- **THEN** ya no está en ningún sitio

#### Scenario: La de otra persona

- **GIVEN** alguien que sólo puede ver las respuestas
- **WHEN** lee una nota que no es suya
- **THEN** no la puede quitar

### Requirement: Rellenar lo que es de la unidad

Quien ve una respuesta debe (MUST) poder rellenar en ella las preguntas de la unidad, las de la última versión publicada, aunque deje alguna sin responder. Nada se debe (MUST NOT) guardar hasta que lo diga, y se le debe (MUST) avisar si se va sin guardarlo. Lo que se calcula con lo respondido se debe (MUST) volver a calcular si cambia.

#### Scenario: Una respuesta de antes

- **GIVEN** una respuesta que llegó antes de que hubiera preguntas para la unidad
- **WHEN** se publican y alguien la abre
- **THEN** las puede rellenar, y están vacías

#### Scenario: Se va sin guardar

- **GIVEN** alguien que ha escrito un número de expediente y no lo ha guardado
- **WHEN** pulsa un enlace a otra página
- **THEN** se le pregunta si lo guarda, y puede quedarse

#### Scenario: Al aceptar una solicitud

- **GIVEN** una solicitud con algo escrito en ese apartado y sin guardar
- **WHEN** quien la revisa pulsa «Aceptar»
- **THEN** se guarda antes de aceptarla

### Requirement: Dos personas rellenan lo mismo

Si alguien guarda algo de la unidad mientras otra persona lo está rellenando, ninguna debe (MUST NOT) perder lo suyo sin saberlo. Se debe (MUST) guardar quién cambió cada respuesta, cuándo y qué ponía antes.

#### Scenario: La misma pregunta

- **GIVEN** dos personas con la misma solicitud abierta, y una guarda un importe
- **WHEN** la otra guarda otro distinto
- **THEN** no se guarda todavía: lee el que ha puesto la primera y elige con cuál se queda

#### Scenario: Preguntas distintas

- **GIVEN** dos personas que rellenan cada una una pregunta
- **WHEN** guardan las dos
- **THEN** están las dos respuestas

### Requirement: Leer lo de la unidad en la tabla

Las respuestas de la unidad deben (MUST) estar en la tabla y en las descargas, después de las demás. Se debe (MUST) poder buscar en ellas y ordenar por ellas, y saber que no son de quien respondió.

#### Scenario: Buscar un expediente

- **GIVEN** varias solicitudes con su número de expediente
- **WHEN** alguien escribe uno en el buscador
- **THEN** sale esa solicitud

### Requirement: Elegir las columnas

Cada persona que ve las respuestas de un formulario debe (MUST) poder elegir qué columnas ve en la tabla, y deben (MUST) ser las mismas cuando vuelva. No debe (MUST NOT) cambiar lo que ven las demás, ni lo que se encuentra al buscar, ni lo que se descarga. El número, el estado y la nota deben (MUST) verse siempre.

#### Scenario: Sólo unas pocas

- **GIVEN** un formulario con ocho preguntas
- **WHEN** alguien deja marcadas la fecha y dos de ellas
- **THEN** la tabla tiene el número y esas tres columnas, también al volver otro día, y las demás personas las ven todas

#### Scenario: Buscar lo que no se ve

- **GIVEN** alguien que ha quitado la columna «Aula»
- **WHEN** busca «Aula 3»
- **THEN** sale la respuesta que lo dice

#### Scenario: Una pregunta nueva

- **GIVEN** alguien que ha quitado unas columnas
- **WHEN** se publica el formulario con una pregunta más
- **THEN** la columna de esa pregunta se ve

#### Scenario: Estaban en ese orden

- **GIVEN** una tabla en el orden de una columna
- **WHEN** alguien quita esa columna
- **THEN** quedan en el orden de siempre, con las más recientes primero

### Requirement: Rellenar muchas desde una hoja de cálculo

Quien ve las respuestas debe (MUST) poder rellenar lo de la unidad en muchas a la vez con la hoja de cálculo que se descarga. Antes de guardar debe (MUST) leer qué va a cambiar, y se debe (MUST) guardar todo o nada. No debe (MUST NOT) cambiar nada más, ni borrar por una casilla en blanco. De las respuestas que no ve, no debe (MUST NOT) saber ni que existen.

#### Scenario: Los expedientes de todas

- **GIVEN** la hoja descargada, con un número de expediente escrito en dos de sus filas
- **WHEN** alguien la sube
- **THEN** lee esas dos respuestas con lo que se va a poner en cada una, y se guarda cuando lo dice

#### Scenario: Un importe demasiado alto

- **GIVEN** una hoja con cien filas, y en una de ellas un importe mayor que el máximo
- **WHEN** alguien la sube
- **THEN** lee en qué fila está y qué le pasa, y no se guarda ninguna

#### Scenario: Otra persona ha escrito mientras tanto

- **GIVEN** alguien que está leyendo qué va a cambiar
- **WHEN** otra persona rellena una de esas respuestas, y después la primera pulsa «Guardar»
- **THEN** no se guarda nada todavía, y lee otra vez qué va a cambiar

#### Scenario: Una que no ve

- **GIVEN** una persona que sólo ve las respuestas de una facultad
- **WHEN** sube una hoja con el número de una respuesta de otra
- **THEN** lee que no hay ninguna con ese número

#### Scenario: Guardada con otro programa

- **GIVEN** la hoja abierta y guardada con LibreOffice, sin las columnas de quien respondió y con las filas en otro orden
- **WHEN** alguien la sube
- **THEN** cada casilla va a su respuesta

### Requirement: Columnas con el mismo nombre

En la hoja de cálculo, el título de una columna de la unidad no debe (MUST NOT) ser igual que el de otra: si lo es, debe (MUST) llevar detrás «(unidad)».

#### Scenario: Dos importes

- **GIVEN** un formulario que pregunta el importe, y una pregunta de la unidad que se llama igual
- **WHEN** alguien descarga las respuestas
- **THEN** la columna de la unidad es «Importe (unidad)»

### Requirement: Saber con qué versión se respondió

Si el formulario ha cambiado desde que se envió una respuesta, al abrirla se debe (MUST) decir con qué versión se rellenó. Quien edita el formulario debe (MUST) poder ver cómo era.

#### Scenario: De una versión anterior

- **GIVEN** una respuesta a la primera versión de un formulario que ya va por la tercera
- **WHEN** quien lo edita la abre
- **THEN** pone que es de la versión 1, con un enlace para verla

#### Scenario: La de ahora

- **GIVEN** un formulario que no ha cambiado
- **WHEN** alguien abre una respuesta
- **THEN** no pone nada de la versión

### Requirement: Las fechas de un horario en su propia hoja

La hoja de cálculo debe (MUST) tener una hoja más por cada horario del formulario, con una línea por cada fecha que sale: el número de la respuesta, la fecha, el día de la semana y sus horas. Al abrir una respuesta, las fechas se deben (MUST) poder ver.

#### Scenario: Ver quién coincide

- **GIVEN** dos personas que piden un aula los lunes a horas que se pisan
- **WHEN** quien ve las respuestas ordena esa hoja por fecha y por hora
- **THEN** las dos salen una detrás de otra en cada lunes

### Requirement: Con miles de respuestas

Lo que tarda en abrirse una respuesta o una página de la tabla no debe (MUST NOT) depender de cuántas notas, cambios de estado o correcciones tengan las demás. El servidor debe (MUST) pedir todo eso a la base de datos de una vez.

#### Scenario: Una encuesta a toda la universidad

- **GIVEN** un formulario con 20 000 respuestas
- **WHEN** quien lo gestiona abre la tabla
- **THEN** la ve en menos de un segundo en una máquina como las que se piden para instalarlo

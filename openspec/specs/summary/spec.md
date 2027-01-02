# summary Specification

## Purpose

Qué dicen juntas todas las respuestas de un formulario, pregunta por pregunta.

## Requirements

### Requirement: Un resumen sin preparar nada

Todo formulario con respuestas debe (MUST) tener un resumen de todas ellas, pregunta por pregunta y en el orden del formulario. Lo deben (MUST) poder ver las mismas personas que ven las
respuestas, y nadie más.

#### Scenario: Recién publicado

- **GIVEN** un formulario que ha recibido su primera respuesta
- **WHEN** quien lo creó pulsa «Resumen»
- **THEN** ve todas sus preguntas, con lo que se ha respondido a cada una

#### Scenario: Nadie ha respondido a una pregunta

- **WHEN** una pregunta no tiene ninguna respuesta
- **THEN** sale en su sitio y lo dice

#### Scenario: Alguien que no puede ver las respuestas

- **WHEN** abre la dirección del resumen
- **THEN** no ve nada de él, como tampoco ve la tabla

### Requirement: Cada tipo de pregunta, a su manera

El resumen debe (MUST) decir, de las opciones, cuántas personas han elegido cada una; de una valoración, su media y cuántas hay de cada nivel; de una recomendación, su índice; al ordenar, el puesto
medio de cada opción; de una escala por filas, cómo se reparte cada fila; de los números y las fechas, los extremos y cómo se reparten; de los textos, los últimos; y de los ficheros, cuántos hay
y cuánto ocupan. Los porcentajes se deben (MUST) calcular sobre quienes han respondido a esa pregunta.

#### Scenario: Una pregunta que no era obligatoria

- **GIVEN** diez respuestas, y sólo cuatro a la pregunta «¿Vas a venir?», tres de ellas «Sí»
- **WHEN** alguien mira el resumen
- **THEN** «Sí» tiene un 75 %, y pone que hay cuatro respuestas

#### Scenario: Un índice de recomendación

- **GIVEN** seis personas que ponen un 9 o un 10, dos que ponen un 7 y dos que ponen un 3
- **WHEN** alguien mira el resumen
- **THEN** el índice es +40

#### Scenario: Muchos números distintos

- **GIVEN** un número que va de 0 a 4200
- **WHEN** alguien mira el resumen
- **THEN** están juntos en tramos redondos, y no hay más de catorce columnas

### Requirement: Un formulario que ha cambiado

Las respuestas de todas las versiones se deben (MUST) contar juntas si la pregunta se responde igual. Si ya no está, o se responde de otra forma, no se deben (MUST NOT) mezclar, y tampoco se deben
(MUST NOT) perder.

#### Scenario: Se corrige el texto de una pregunta

- **WHEN** se publica otra versión con ese cambio
- **THEN** lo respondido antes y después se cuenta junto, con el texto de ahora

#### Scenario: Se quita una opción

- **GIVEN** una opción que han elegido once personas
- **WHEN** se quita del formulario
- **THEN** sigue en el resumen, y pone que ya no está

#### Scenario: Una valoración pasa de 5 a 10 niveles

- **WHEN** alguien mira el resumen
- **THEN** la de 10 está en su sitio, y la de 5 al final, cada una con su media

### Requirement: Leer todos los textos de una pregunta

Se debe (MUST) poder leer todo lo que se ha escrito en una pregunta, con los más recientes primero, y abrir la respuesta en la que está cada texto.

#### Scenario: Más de los que caben

- **GIVEN** una pregunta con 65 textos
- **WHEN** alguien pulsa «Ver las 65»
- **THEN** los lee por páginas, y desde cada uno abre su respuesta entera

### Requirement: Un gráfico no depende de verlo

Todos los números de un gráfico deben (MUST) estar escritos, y se deben (MUST) poder leer como una tabla con un lector de pantalla. Lo que distingue un color de otro debe (MUST) verse también sin
colores y con cualquiera que haya elegido la universidad. Se debe (MUST) poder imprimir.

#### Scenario: Con un lector de pantalla

- **WHEN** alguien llega a un gráfico de barras
- **THEN** oye una tabla con cada opción, cuántas personas la han elegido y su porcentaje

#### Scenario: En una impresora en blanco y negro

- **WHEN** alguien imprime una escala por filas de cinco opciones
- **THEN** cada parte de la barra se distingue de la de al lado

### Requirement: Cuánto se suele tardar

El resumen debe (MUST) decir lo que tarda la persona que está en medio de todas, si se sabe de más de una.

#### Scenario: Alguien termina al día siguiente

- **GIVEN** tres personas que tardan cinco minutos, seis minutos y un día
- **WHEN** alguien mira el resumen
- **THEN** pone que suelen tardar seis minutos

### Requirement: Las notas de un cuestionario

El resumen de un cuestionario debe (MUST) decir la nota media, la mediana, la más baja, la más alta y cuántas personas hay en cada tramo. Sólo deben (MUST) contar las notas a las que no les falta nada
por corregir, y se debe (MUST) decir cuántas faltan. No debe (MUST NOT) decir de quién es ninguna.

#### Scenario: Faltan notas por corregir

- **GIVEN** un cuestionario con 24 respuestas, cinco de ellas con algo por corregir
- **WHEN** alguien abre su resumen
- **THEN** la media es la de las otras 19
- **AND** lee que faltan cinco notas, con un enlace para corregirlas

#### Scenario: Ninguna nota está terminada

- **WHEN** a todas les falta algo por corregir
- **THEN** no hay ninguna media, y sí los aciertos de lo que se corrige solo

#### Scenario: No todas las personas responden las mismas preguntas

- **GIVEN** un cuestionario en el que unas personas responden 8 puntos y otras 10
- **WHEN** alguien abre su resumen
- **THEN** la media y el reparto están en porcentaje

#### Scenario: Un formulario sin puntos

- **WHEN** alguien abre su resumen
- **THEN** no dice nada de notas ni de aciertos

### Requirement: Los aciertos de cada pregunta

El resumen de un cuestionario debe (MUST) decir de cada pregunta con puntos qué parte de las personas la acierta, la acierta en parte, no la acierta o la deja sin responder, y señalar en su gráfico
cuál es la correcta. Lo que está por corregir no debe (MUST NOT) contar.

#### Scenario: Una pregunta que casi nadie acierta

- **GIVEN** una pregunta que aciertan 6 de 24 personas
- **WHEN** alguien mira los aciertos de cada pregunta
- **THEN** lee que la acierta un 25 %, al lado de las demás

#### Scenario: Una respuesta escrita de varias maneras

- **GIVEN** una pregunta de texto que se corrige sola, en la que se ha escrito «La hoja» y «la hoja.»
- **WHEN** alguien mira su gráfico
- **THEN** las dos cuentan como la misma, y lo que vale va primero

#### Scenario: Una pregunta corregida sólo a medias

- **GIVEN** una pregunta que corrige una persona, con 19 respuestas corregidas de 24
- **WHEN** alguien mira sus aciertos
- **THEN** se calculan sobre 19, y lo dice

### Requirement: Cómo se reparten las horas

El resumen de una pregunta de hora debe (MUST) decir la primera, la última y cuántas hay en cada tramo. Los tramos deben (MUST) ser seguidos e iguales, de los que usa la gente: de un cuarto, de media hora, de una hora o de dos.

#### Scenario: Pocas horas distintas

- **GIVEN** respuestas a las 09:30, a las 10:30 y a las 10:30
- **WHEN** alguien mira el resumen
- **THEN** hay una columna para las 09:30, otra vacía para las 10:00 y otra con dos para las 10:30

#### Scenario: A lo largo de todo el día

- **GIVEN** respuestas desde las 00:00 hasta las 23:59
- **WHEN** alguien mira el resumen
- **THEN** no hay más de doce columnas, y pone que cada una empieza a la hora que se lee debajo

### Requirement: Cuántas personas han aceptado un texto

De una pregunta para aceptar un texto, el resumen debe (MUST) decir cuántas personas lo han aceptado, sin llamar «no» a las que no la han marcado.

#### Scenario: Una autorización optativa

- **GIVEN** diez respuestas, y cuatro con la autorización marcada
- **WHEN** alguien mira el resumen
- **THEN** pone que la han aceptado cuatro personas

### Requirement: Cuántas plazas quedan de cada opción

En el resumen, cada opción con las plazas limitadas debe (MUST) decir cuántas quedan y cuántas había.

#### Scenario: Un turno casi lleno

- **GIVEN** un turno de 20 plazas con 17 personas
- **WHEN** quien ve las respuestas abre el resumen
- **THEN** lee «Quedan 3 de 20» junto a ese turno

### Requirement: Cuándo han llegado las respuestas

El resumen debe (MUST) decir cuántas respuestas llegaron cada día, semana, mes o año, con los días de la zona horaria de la universidad. Si llegaron todas el mismo día, no debe (MUST NOT) tener ese gráfico.

#### Scenario: Después de un recordatorio

- **GIVEN** una encuesta con diez respuestas el lunes, una el martes y quince el miércoles
- **WHEN** alguien abre su resumen
- **THEN** ve una columna por día, con cuántas llegaron en cada uno

#### Scenario: Cerca de medianoche

- **GIVEN** una universidad de Madrid y una respuesta enviada allí a las 00:10 del martes
- **WHEN** alguien abre el resumen
- **THEN** cuenta en el martes

### Requirement: Cómo van las solicitudes

El resumen de una solicitud debe (MUST) decir cuántas hay en cada estado, cuántas faltan por revisar y cuántos días laborables lleva esperando la que más. También debe (MUST) decir cuántas llegan y cuántas se resuelven en los mismos días. Quien ve sólo algunas respuestas debe (MUST) tener sólo las suyas.

#### Scenario: Falta trabajo por hacer

- **GIVEN** una solicitud con dos envíos sin revisar, el primero llegado hace cuatro días laborables
- **WHEN** quien los revisa abre el resumen
- **THEN** lee que faltan dos y cuánto lleva esperando el primero, con un enlace para revisarlos

#### Scenario: Llega más de lo que se resuelve

- **GIVEN** una semana en la que llegan veinte y se resuelven cinco
- **WHEN** alguien abre el resumen
- **THEN** ve las dos columnas de esa semana a la misma escala

#### Scenario: Una persona que ve sólo las de su facultad

- **WHEN** abre el resumen
- **THEN** ninguna cantidad incluye las de otra

### Requirement: Cuánto se tarda en resolver una solicitud

El resumen de una solicitud debe (MUST) decir la media, la mediana, los extremos y el reparto de los días laborables que pasan desde que llega cada una hasta que se acepta o se deniega. Los días laborables deben (MUST) ser de lunes a viernes, y se debe (MUST) decir que no se descuentan los festivos.

#### Scenario: Un fin de semana en medio

- **GIVEN** una solicitud que llega un viernes y se acepta el lunes siguiente
- **WHEN** alguien abre el resumen
- **THEN** cuenta como un día

#### Scenario: Una que se volvió a abrir

- **GIVEN** una solicitud denegada el miércoles, abierta otra vez el jueves y aceptada el martes siguiente
- **WHEN** alguien abre el resumen
- **THEN** cuenta hasta el martes

#### Scenario: Ninguna está resuelta

- **WHEN** alguien abre el resumen
- **THEN** lo dice, en vez de enseñar un gráfico vacío

### Requirement: Contar sólo las que tienen una respuesta

Al pulsar una opción en un gráfico del resumen, se deben (MUST) contar sólo las respuestas que la tienen. Con varias opciones de una pregunta debe (MUST) valer cualquiera, y entre preguntas se deben (MUST) cumplir todas. La pregunta en la que se pulsa no se debe (MUST NOT) filtrar a sí misma. Siempre se debe (MUST) ver cuántas se cuentan y de cuántas.

#### Scenario: Qué dicen quienes han puesto un 1

- **GIVEN** una encuesta con 120 respuestas, 9 de ellas con un 1 en la valoración
- **WHEN** alguien pulsa el 1 en el gráfico de la valoración
- **THEN** lee «9 de 120 respuestas», y los textos de las demás preguntas son los de esas nueve personas
- **AND** en la valoración siguen estando los demás niveles

#### Scenario: Dos opciones de una pregunta y una de otra

- **WHEN** alguien pulsa «Derecho» y «Medicina» en la facultad, y «No» en «¿Volverás?»
- **THEN** se cuentan quienes son de cualquiera de las dos facultades y han respondido que no

#### Scenario: Con el teclado

- **WHEN** alguien llega a una opción con el tabulador y pulsa la barra espaciadora
- **THEN** se filtra igual que con el ratón, y se queda en esa opción

#### Scenario: Volver atrás

- **GIVEN** un resumen con dos filtros
- **WHEN** alguien pulsa «Atrás» en su navegador
- **THEN** queda sólo el primero

### Requirement: Contar sólo las de unas fechas

El resumen se debe (MUST) poder limitar a los últimos días o a los que hay entre dos fechas, las dos incluidas, en la zona horaria de la universidad. En una solicitud, lo que se tarda en resolver debe (MUST) ser lo de las que se resolvieron en esas fechas.

#### Scenario: Las respuestas de una semana

- **WHEN** alguien elige entre el 11 y el 17 de enero
- **THEN** se cuenta lo que llegó desde el principio del día 11 hasta el final del 17

#### Scenario: Una solicitud que llegó antes

- **GIVEN** una solicitud que llegó el 30 de diciembre y se aceptó el 5 de enero
- **WHEN** alguien elige las fechas de enero
- **THEN** cuenta en lo que se tarda en resolver, y no en los estados

### Requirement: Un filtro no cambia lo que se enseña a otras personas

Lo que se presenta y lo que se publica deben (MUST) ser siempre todas las respuestas. Mientras hay un filtro, el resumen no debe (MUST NOT) ofrecer presentarlo ni publicarlo. Al imprimirlo, debe (MUST) decir qué se ha contado.

#### Scenario: Una hoja en una reunión

- **GIVEN** un resumen sólo con las respuestas de Derecho
- **WHEN** alguien lo imprime
- **THEN** en la hoja pone que sólo se cuentan ésas

### Requirement: Comparar lo que dice cada grupo

El resumen se debe (MUST) poder comparar según una pregunta de una opción, de varias, de sí y no o de valoración. Cada gráfico debe (MUST) tener entonces una fila por cada respuesta que tenga esa pregunta, con cuántas personas hay en ella. Quien no la haya respondido debe (MUST) estar en una fila aparte. Lo que no se puede comparar debe (MUST) salir como siempre.

#### Scenario: Qué facultad está menos contenta

- **GIVEN** una encuesta con una pregunta de facultad y una valoración
- **WHEN** alguien elige «Facultad» en «Comparar según»
- **THEN** la valoración tiene una fila por facultad, con su reparto, su media y cuántas personas la han respondido

#### Scenario: Cuánto gasta cada departamento

- **GIVEN** un formulario que pide el importe de una factura y el departamento
- **WHEN** alguien compara según el departamento
- **THEN** lee el importe medio y el total de cada uno

#### Scenario: Alguien que está en dos grupos

- **GIVEN** una pregunta en la que se pueden marcar varios días
- **WHEN** alguien compara según ella
- **THEN** quien ha marcado dos días cuenta en la fila de los dos

#### Scenario: Una opción que nadie ha elegido

- **WHEN** alguien compara según una pregunta con una opción sin respuestas
- **THEN** esa opción no tiene fila

### Requirement: Comparar las notas y las solicitudes

Al comparar, el resumen de un cuestionario debe (MUST) decir la nota media de cada grupo, sólo con las notas a las que no les falta nada. El de una solicitud debe (MUST) decir en qué estado están las de cada grupo y cuántos días laborables se tarda de media en resolverlas.

#### Scenario: Una facultad en la que se tarda más

- **GIVEN** una solicitud con una pregunta de facultad
- **WHEN** quien la lleva compara según la facultad
- **THEN** ve cuántas hay aceptadas y denegadas en cada una, y los días que se tarda de media

### Requirement: Comparar sólo algunas

Se debe (MUST) poder comparar y filtrar a la vez, y lo elegido debe (MUST) estar en la dirección de la página. Mientras se compara, el resumen no debe (MUST NOT) ofrecer presentarlo ni publicarlo, y al imprimirlo debe (MUST) decir según qué se compara.

#### Scenario: Sólo las de este mes

- **GIVEN** un resumen comparado según la facultad
- **WHEN** alguien elige los últimos 30 días
- **THEN** cada grupo tiene sólo las respuestas de esos días, y se sigue comparando

#### Scenario: Quitar los filtros

- **GIVEN** un resumen filtrado y comparado
- **WHEN** alguien pulsa «Quitar filtros»
- **THEN** se cuentan todas, y se sigue comparando

### Requirement: Muchas opciones o muchos grupos

Un gráfico comparado no debe (MUST NOT) distinguir más de ocho opciones ni más de treinta grupos. Las opciones menos elegidas y los grupos con menos personas deben (MUST) ir juntos, y si no se pueden juntar porque se podían marcar varias, se debe (MUST) decir que sólo están las más elegidas.

#### Scenario: Una pregunta con doce motivos

- **GIVEN** una pregunta de una opción con doce motivos
- **WHEN** alguien la mira comparada según otra
- **THEN** ve los siete más elegidos y, en otra parte, los demás juntos

### Requirement: Elegir qué se ve primero en el resumen

Quien puede editar un formulario debe (MUST) poder elegir qué gráficos salen en su resumen, en qué orden y en qué apartados con título, y según qué pregunta se compara cada uno. Lo debe (MUST) ver así cualquiera que pueda ver el resumen, también sin publicar otra versión del formulario.

#### Scenario: Las cinco que importan

- **GIVEN** una encuesta de cuarenta preguntas con respuestas
- **WHEN** quien la edita elige cinco gráficos en dos apartados, y lo guarda
- **THEN** el resumen enseña sólo esos cinco, en ese orden y debajo de sus dos títulos

#### Scenario: El mismo gráfico de dos maneras

- **WHEN** pone dos veces la valoración, y la segunda comparada según la facultad
- **THEN** sale primero la de todas las personas, y después la de cada facultad

#### Scenario: Sin ratón

- **WHEN** alguien elige y ordena los gráficos sólo con el teclado y un lector de pantalla
- **THEN** puede hacer lo mismo, y se le dice en qué lugar queda cada uno

#### Scenario: Volver al de siempre

- **WHEN** pulsa «Volver al resumen de siempre»
- **THEN** el resumen tiene otra vez todas las preguntas, en el orden del formulario

### Requirement: Lo que no se ha elegido sigue estando

Quien ve un resumen con los gráficos elegidos debe (MUST) poder verlo entero, y volver. Lo que se está filtrando o comparando no debe (MUST NOT) cambiar al pasar de uno a otro.

#### Scenario: Verlo entero

- **GIVEN** un resumen con cinco gráficos elegidos, filtrado por una facultad
- **WHEN** alguien pulsa «Ver el resumen entero»
- **THEN** están todas las preguntas, sólo con las respuestas de esa facultad

#### Scenario: Una pregunta que ya no está

- **GIVEN** un gráfico elegido de una pregunta que se quita del formulario
- **WHEN** se publica la versión nueva
- **THEN** ese gráfico deja de salir entre los elegidos, y los demás siguen

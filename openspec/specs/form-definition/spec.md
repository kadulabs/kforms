# form-definition Specification

## Purpose

Qué dice un formulario, cómo se escribe y cuándo está bien: el documento que comparten el editor, la exportación, el servidor y la página
donde se rellena.

## Requirements

### Requirement: Un formulario es un documento

Un formulario debe (MUST) escribirse entero en un documento JSON: la versión del formato, el idioma, el título, y las páginas, que contienen
bloques, que contienen preguntas. Leer el documento y volver a escribirlo no debe (MUST NOT) perder ni cambiar nada.

#### Scenario: Ida y vuelta

- **GIVEN** un formulario con todos los tipos de pregunta
- **WHEN** se lee y se vuelve a escribir
- **THEN** el documento dice lo mismo

#### Scenario: Un formato más nuevo

- **WHEN** se lee un formulario escrito con una versión del formato que todavía no se conoce
- **THEN** no se acepta, y se dice que hace falta una versión más nueva de Kadu Forms

### Requirement: Identificadores que no cambian

Cada página, bloque, pregunta y opción debe (MUST) tener un identificador, escrito con minúsculas, números y guiones. No se debe (MUST NOT)
repetir entre las páginas, los bloques y las preguntas de un formulario, ni entre las opciones de una pregunta.

#### Scenario: Cambia el texto de una pregunta

- **GIVEN** una respuesta a la pregunta `people`, con el texto «¿Cuántas personas participan?»
- **WHEN** el texto pasa a ser «¿Cuántas personas irán?»
- **THEN** la respuesta sigue siendo de esa pregunta

#### Scenario: Identificadores repetidos

- **WHEN** dos preguntas de páginas distintas tienen el mismo identificador
- **THEN** el formulario no se acepta, y se dice cuál se repite y dónde

### Requirement: Un documento mal escrito dice dónde está el error

Un documento que no es un formulario no se debe (MUST NOT) aceptar. Se debe (MUST) decir todo lo que está mal, cada cosa con el sitio donde
está, y en castellano.

#### Scenario: Una propiedad que no existe

- **WHEN** una pregunta lleva `requiered`
- **THEN** se dice que esa propiedad no existe, y en qué pregunta está

#### Scenario: Un tipo de pregunta que no existe

- **WHEN** una pregunta es de tipo `colour`
- **THEN** se dice que ese tipo no existe, y cuáles hay

#### Scenario: Varios errores

- **WHEN** hay errores en dos preguntas distintas
- **THEN** se dicen los dos

### Requirement: Saber si un formulario se puede responder

Un formulario bien escrito puede estar a medias. Antes de que alguien lo responda, se debe (MUST) decir todo lo que lo impide: un texto que
falta, una página vacía, un formulario sin preguntas, una pregunta de elegir sin opciones o unos límites que se contradicen.

#### Scenario: Un borrador a medias

- **GIVEN** un formulario con una pregunta que todavía no tiene texto
- **WHEN** se lee
- **THEN** se acepta como borrador
- **AND** al revisarlo se dice que a esa pregunta le falta el texto

#### Scenario: Límites que se contradicen

- **WHEN** una pregunta pide un número con mínimo 10 y máximo 5
- **THEN** al revisarlo se dice que el mínimo es mayor que el máximo

### Requirement: Un resumen para las listas

Un formulario debe (MUST) poder tener un resumen de una línea, que es lo que se lee junto a su título en las listas. Si no lo tiene, sólo se ve el
título.

#### Scenario: Con resumen

- **GIVEN** un formulario con el resumen «Cámaras, sonido y proyección para una actividad.»
- **WHEN** alguien mira la lista de formularios
- **THEN** lo lee junto al título

### Requirement: La dirección de un formulario

La dirección de un formulario debe (MUST) llevar sólo minúsculas, números y guiones. No debe (MUST NOT) ser una de las que usa la aplicación, ni una que
tenga o haya tenido otro formulario. La primera se debe (MUST) proponer a partir del título.

#### Scenario: Una dirección reservada

- **WHEN** un formulario pide la dirección `api`
- **THEN** no se acepta

#### Scenario: A partir del título

- **WHEN** se crea un formulario con el título «Petición de aulas (2.º curso)»
- **THEN** su dirección es `peticion-de-aulas-2-o-curso`

#### Scenario: El mismo título

- **GIVEN** un formulario con la dirección `encuesta`
- **WHEN** se crea otro con el título «Encuesta»
- **THEN** su dirección es `encuesta-2`

### Requirement: La ficha

Un formulario debe (MUST) poder decir quién es responsable de él, a quién va dirigido y cómo se contacta. Cada cosa se puede dejar en blanco.

#### Scenario: Con contacto

- **GIVEN** un formulario con el contacto `aulas@example.org`
- **WHEN** se exporta y se vuelve a leer
- **THEN** sigue teniendo ese contacto

### Requirement: Descargar la definición

Quien creó un formulario debe (MUST) poder descargar su definición en un fichero, sin respuestas. Debe (MUST) decir lo mismo que el editor, y escribirse
siempre en el mismo orden.

#### Scenario: Ida y vuelta por un fichero

- **GIVEN** un formulario con todos los tipos de pregunta
- **WHEN** alguien descarga su definición y crea otro formulario con ella
- **THEN** los dos tienen las mismas páginas, preguntas y opciones

### Requirement: Al menos una página

Un formulario debe (MUST) tener al menos una página, también cuando está a medias.

#### Scenario: Un fichero sin páginas

- **WHEN** se lee un documento con la lista de páginas vacía
- **THEN** no se acepta, y se dice que hace falta una

### Requirement: Preguntas en orden aleatorio

La definición debe (MUST) poder decir que las preguntas de un bloque salen en orden aleatorio, y cuáles de ellas se quedan siempre en su sitio.

#### Scenario: Un formulario de antes

- **GIVEN** una definición que no dice nada del orden
- **WHEN** se carga
- **THEN** sus preguntas salen en el orden en que están escritas

#### Scenario: Con una fija

- **GIVEN** un bloque de cinco preguntas en orden aleatorio, con la primera fija
- **WHEN** se ordena para cualquier persona
- **THEN** la primera sigue siendo la primera
- **AND** ninguna pregunta sale de su bloque

### Requirement: Opciones en orden aleatorio

La definición debe (MUST) poder decir que las opciones de una pregunta salen en orden aleatorio. «Otro», «Todas las anteriores» y «Ninguna de las anteriores» no se deben (MUST NOT) mover de su sitio.

#### Scenario: Con «Otro» al final

- **GIVEN** una pregunta con seis opciones y «Otro», en orden aleatorio
- **WHEN** se ordena para cualquier persona
- **THEN** «Otro» sigue siendo la última

### Requirement: Preguntas de valoración y de recomendación

La definición debe (MUST) admitir preguntas de valoración, de 2 a 10 niveles y con estrellas, corazones o números, y de recomendación, siempre del 0 al 10. Las dos deben (MUST) poder decir qué
significa cada extremo.

#### Scenario: Demasiados niveles

- **WHEN** alguien usa un documento con una valoración de 12 niveles
- **THEN** se rechaza, y se dice en qué pregunta está el error

#### Scenario: Sin decir cuántos niveles

- **WHEN** una valoración no dice cuántos niveles tiene
- **THEN** son cinco estrellas

### Requirement: Escalas por filas y listas para ordenar

La definición debe (MUST) admitir una escala, con varias filas y hasta siete opciones iguales para todas, y una lista de opciones para poner en orden.

#### Scenario: Más opciones de las que caben

- **WHEN** alguien quiere publicar una escala con ocho opciones
- **THEN** no puede, y se dice en qué pregunta está el error

#### Scenario: Dos filas con el mismo identificador

- **WHEN** alguien usa un documento con una escala que repite el identificador de una fila
- **THEN** se rechaza, y se dice dónde está cada una

### Requirement: Números y pasos

La definición debe (MUST) poder decir que las preguntas se numeran y que los pasos no se ven. Si no dice nada, las preguntas no llevan número y los pasos se ven.

#### Scenario: No dice nada de los números

- **WHEN** alguien abre un formulario que no dice nada de los números ni de los pasos
- **THEN** lo ve igual que antes

### Requirement: Condiciones y saltos

La definición debe (MUST) poder decir con qué respuestas de una pregunta anterior aparece otra pregunta, un bloque o una página; y a qué página posterior se va al acabar una página, siempre o según una
respuesta.

#### Scenario: Una condición a medias

- **GIVEN** una pregunta que depende de otra que está después
- **WHEN** se guarda el borrador
- **THEN** se guarda, y al revisarlo se dice qué le pasa y dónde

#### Scenario: Una página a la que no se llega

- **GIVEN** un formulario en el que todos los saltos pasan por encima de una página
- **WHEN** se revisa
- **THEN** se dice que nadie puede llegar a ella

### Requirement: Imágenes en la definición

Un bloque, una pregunta y cada opción de las preguntas de elegir deben (MUST) poder tener una imagen, con su tamaño y con lo que se ve en ella. En un bloque y en una pregunta, un formulario no se debe
(MUST NOT) poder publicar si no pone lo que se ve ni dice que es sólo un adorno.

#### Scenario: Falta lo que se ve

- **GIVEN** una pregunta con una imagen, sin nada más
- **WHEN** se revisa el formulario
- **THEN** se dice que falta poner lo que se ve en ella, y lleva al sitio donde se escribe

#### Scenario: Es un adorno

- **GIVEN** un bloque con una imagen que es sólo un adorno
- **WHEN** se revisa el formulario
- **THEN** no falta nada

### Requirement: Las imágenes van con la definición

El fichero de una definición debe (MUST) llevar dentro sus imágenes. Al crear un formulario con él se debe (MUST) comprobar que están todas y que son las que dice.

#### Scenario: De una universidad a otra

- **GIVEN** la definición de un formulario con imágenes, descargada de otra instalación
- **WHEN** alguien crea uno con ese fichero
- **THEN** el nuevo se ve igual, sin pedir nada a la otra instalación

#### Scenario: Una imagen que no vale

- **GIVEN** un fichero donde una de las imágenes está estropeada
- **WHEN** alguien intenta crear un formulario con él
- **THEN** se dice que una de sus imágenes no se puede abrir, y no se crea nada

### Requirement: Vídeos en la definición

Un bloque y una pregunta deben (MUST) poder tener un vídeo, con su dirección, de qué trata y, si se quiere, lo que se dice en él. Un formulario no se debe (MUST NOT) poder publicar si a un vídeo le falta de qué trata,
o si su dirección no está entera o no es segura (`https://`).

#### Scenario: Una dirección a medias

- **GIVEN** un bloque con un vídeo que tiene como dirección «video.example.org/edificio»
- **WHEN** se revisa el formulario
- **THEN** se dice que a su vídeo le falta la dirección, o que no empieza por `https://`, y lleva al sitio donde se escribe

#### Scenario: Falta de qué trata

- **GIVEN** una pregunta con un vídeo que sólo tiene su dirección
- **WHEN** se revisa el formulario
- **THEN** se dice que falta poner de qué trata

### Requirement: Formato de los textos en la definición

La descripción de un formulario, de una página y de un bloque, la pregunta, su ayuda y las opciones deben (MUST) poder decir qué partes van en negrita, en cursiva, subrayadas o de otro color. Todas menos las opciones
deben (MUST) poder tener además partes de otro tamaño y enlaces. El texto no debe (MUST NOT) llevar ningún signo de su formato. Un enlace sólo debe (MUST) poder llevar a una web o a un correo.

#### Scenario: Se descarga la definición

- **GIVEN** una pregunta con una palabra en negrita
- **WHEN** se descarga la definición del formulario
- **THEN** el texto de la pregunta está tal cual, y aparte se dice desde qué carácter hasta cuál va en negrita

#### Scenario: Un enlace que es un programa

- **GIVEN** un fichero con un enlace que empieza por `javascript:`
- **WHEN** alguien lo carga
- **THEN** no se admite, y se dice en qué sitio está

#### Scenario: Sólo cambia el formato

- **GIVEN** un formulario publicado
- **WHEN** quien edita pone en negrita una parte de una pregunta y va a publicar
- **THEN** lee que ha cambiado el formato de esa pregunta, y no su texto

### Requirement: Fórmulas en la definición

Una parte de un texto que puede llevar formato debe (MUST) poder ser una fórmula, escrita en LaTeX. El texto de esa parte debe (MUST) ser cómo se lee, y es lo que sale donde no se puede dibujar.

#### Scenario: La tabla de respuestas

- **GIVEN** una opción que es la fórmula de «2 x más 1»
- **WHEN** alguien la elige
- **THEN** en la tabla de respuestas y en las descargas está «2 x más 1»

#### Scenario: Está mal escrita en un fichero

- **GIVEN** un fichero con una fórmula a la que le falta una llave
- **WHEN** alguien lo carga
- **THEN** se admite, y en el formulario se ve cómo se lee

### Requirement: El aspecto en la definición

La definición de un formulario debe (MUST) poder decir su tema o su color, cómo es su portada, y sus imágenes de cabecera, de logotipo y de fondo. Todo se debe (MUST) poder omitir, y
entonces el formulario se ve como dice la universidad. Sus imágenes deben (MUST) guardarse, descargarse y cargarse como las de las preguntas.

#### Scenario: Llevar un formulario con aspecto propio a otra universidad

- **GIVEN** un formulario con el tema «Teja» y una imagen de cabecera
- **WHEN** alguien descarga su definición y crea otro con ella en otra instalación
- **THEN** se ve con el mismo tema y la misma imagen
- **AND** arriba está el nombre o el logotipo de la otra universidad

#### Scenario: Una imagen de cabecera sin explicar

- **GIVEN** una imagen de cabecera de la que no se dice qué se ve, ni que es sólo un adorno
- **WHEN** alguien intenta publicar el formulario
- **THEN** no se publica, y se dice qué falta

#### Scenario: Un color mal escrito

- **WHEN** alguien carga una definición cuyo color es `rojo`
- **THEN** se dice que ese dato está mal, y no se crea nada

### Requirement: Traducciones en la definición

Una definición debe (MUST) poder llevar cualquiera de los textos que lee una persona en otros idiomas, y decir cuáles de ellos se ofrecen a quien responde. Con cada traducción debe (MUST) poder ir lo que decía el original cuando se hizo.

#### Scenario: Un código de idioma que no existe

- **WHEN** se carga una definición con una traducción a `english`
- **THEN** no se admite, y se dice en qué sitio está el error

#### Scenario: Se quita una pregunta que estaba traducida

- **WHEN** la definición conserva la traducción de una pregunta que ya no tiene
- **THEN** el formulario se puede publicar y responder, y ese texto no se ve

#### Scenario: Un idioma que aún no se ofrece

- **GIVEN** un formulario con una traducción al francés a medias, que no se ofrece
- **WHEN** alguien lo abre
- **THEN** no puede elegir el francés, y su navegador no recibe esos textos

### Requirement: Para qué son los datos

Un formulario debe (MUST) poder decir para qué son los datos que pide y cuánto tiempo se guardan. Cada cosa se puede dejar en blanco, y se puede traducir.

#### Scenario: Se guarda en un fichero

- **GIVEN** un formulario que dice que sus datos son para organizar un taller y se guardan hasta final de curso
- **WHEN** se exporta y se vuelve a leer
- **THEN** sigue diciendo las dos cosas

### Requirement: Condiciones con varias cosas

Una condición debe (MUST) poder pedir varias cosas de las respuestas anteriores, y decir si se cumplen todas o basta una. De cada pregunta se debe (MUST) poder pedir una de sus respuestas, que esté entre dos límites, o que esté respondida o no.

#### Scenario: Una cantidad y una opción

- **GIVEN** una pregunta que aparece si el viaje cuesta 300 € o más y se va en avión
- **WHEN** alguien responde 300 y «En avión»
- **THEN** la pregunta aparece

#### Scenario: Falta una de las dos

- **GIVEN** esa misma pregunta
- **WHEN** alguien responde 300 y «En tren»
- **THEN** la pregunta no aparece, ni se envía

#### Scenario: Unos límites que no puede cumplir nadie

- **GIVEN** una condición con un mínimo mayor que su máximo, o que el máximo de la pregunta
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y se dice cuál de las condiciones es

### Requirement: Un límite que es otra respuesta

El mínimo y el máximo de una fecha, una hora o un número deben (MUST) poder ser lo respondido en una pregunta anterior del mismo tipo. En una fecha se debe (MUST) poder decir cuántos días antes o después, y en una hora, cuántos minutos. Si esa pregunta no tiene respuesta, no debe (MUST NOT) haber límite.

#### Scenario: Volver antes de salir

- **GIVEN** un día de vuelta que no puede ser antes que el de ida
- **WHEN** alguien envía una vuelta del 9 de marzo con una ida del 10
- **THEN** no se admite, y el límite que se dice es el 10 de marzo

#### Scenario: La otra está en blanco

- **GIVEN** ese mismo formulario
- **WHEN** alguien responde la vuelta y deja en blanco la ida
- **THEN** la vuelta se admite

#### Scenario: Se compara con algo que va después

- **GIVEN** un límite que depende de una pregunta que va después, que ya no está o que es de otro tipo
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y se dice qué límite es

### Requirement: Un límite según el día en que se responde

El mínimo y el máximo de una fecha deben (MUST) poder ser el día en que se responde, con unos días antes o después. El día debe (MUST) ser el de la zona horaria de la instalación. Lo que se envió bien debe (MUST) seguir bien cuando se lee más tarde.

#### Scenario: Con quince días de antelación

- **GIVEN** una fecha que tiene que ser desde 15 días después del día en que se responde
- **WHEN** alguien responde el 10 de marzo que es para el 24
- **THEN** no se admite, y lee que la primera fecha posible es el 25 de marzo

#### Scenario: Empieza antes de medianoche

- **GIVEN** alguien que elige el primer día posible a las 23:50
- **WHEN** lo envía a las 00:10
- **THEN** se admite

#### Scenario: Se lee un mes después

- **GIVEN** una reserva que se hizo para el día siguiente
- **WHEN** quien la recibe la abre un mes después
- **THEN** ve la respuesta entera, como se envió

### Requirement: Obligatoria sólo con algunas respuestas

Una pregunta debe (MUST) poder ser obligatoria sólo cuando se cumple una condición sobre las preguntas de antes. Cuando no se cumple, o no se puede saber, se debe (MUST) poder dejar en blanco. Si es obligatoria siempre, la condición no cuenta.

#### Scenario: Un correo o un teléfono

- **GIVEN** un teléfono que es obligatorio si el correo está sin responder
- **WHEN** alguien envía el formulario sin ninguno de los dos
- **THEN** no se admite, y lee que le falta el teléfono

#### Scenario: Con el correo basta

- **GIVEN** un teléfono que es obligatorio si el correo está sin responder
- **WHEN** alguien escribe su correo y deja en blanco el teléfono
- **THEN** se envía

### Requirement: Un bloque que avisa

Un bloque debe (MUST) poder ser un aviso, y un aviso debe (MUST) poder no dejar enviar. Lo que responda quien ve uno de estos no se debe (MUST NOT) admitir, tampoco si llega por la API. Un formulario en el que lo vería todo el mundo no se debe (MUST NOT) poder publicar.

#### Scenario: Llega por la API

- **GIVEN** un aviso que no deja enviar a quien no trabaja en la universidad
- **WHEN** alguien envía por la API que no trabaja en ella
- **THEN** no se admite ni se guarda

#### Scenario: Lo vería todo el mundo

- **WHEN** alguien quiere publicar un aviso que no deja enviar y que no depende de nada
- **THEN** no puede, y lee qué le falta

### Requirement: Opciones que dependen de otra respuesta

Una pregunta de una o de varias opciones debe (MUST) poder ofrecer cada opción sólo con algunas respuestas a otra pregunta de antes. La que no dice con cuáles se debe (MUST) ofrecer siempre. Una que no se ofrece no se debe (MUST NOT) admitir como respuesta. No se debe (MUST NOT) poder publicar una que no se ofrece nunca.

#### Scenario: Un edificio de otro campus

- **GIVEN** una pregunta de edificio que depende del campus, con el aulario sólo en el campus sur
- **WHEN** llega una respuesta con el campus norte y el aulario
- **THEN** no se admite

#### Scenario: Se borra la única respuesta con la que se ofrecía

- **GIVEN** un edificio que sólo se ofrece con el campus este
- **WHEN** alguien borra el campus este de la otra pregunta
- **THEN** no se puede publicar, y se dice que una de las opciones no se puede elegir con ninguna respuesta

### Requirement: Una pregunta sin opciones que ofrecer

Si con lo respondido no queda ninguna opción, la pregunta no debe (MUST NOT) aparecer, aunque sea obligatoria. Si quedan menos de las que hay que marcar, debe (MUST) bastar con las que hay.

#### Scenario: Un campus sin edificios

- **GIVEN** una pregunta de edificio, obligatoria, y un campus con el que no se ofrece ninguno
- **WHEN** alguien elige ese campus
- **THEN** no se le pregunta el edificio, y puede enviar

### Requirement: Preguntas que se calculan

Una pregunta de número, fecha, hora o texto debe (MUST) poder llevar una fórmula con las respuestas a preguntas que van antes. Su respuesta debe (MUST) ser lo que sale de la fórmula, con los decimales de la pregunta, salvo que sea sólo una propuesta. Lo que no aparece debe (MUST) contar como en blanco.

#### Scenario: El importe de un alojamiento

- **GIVEN** una pregunta que se calcula así: las noches por 60,5 si la habitación es doble, y por 40 si no
- **WHEN** alguien responde 3 noches y habitación doble
- **THEN** su respuesta es 181,5

#### Scenario: Falta una respuesta

- **GIVEN** esa misma pregunta
- **WHEN** alguien deja en blanco las noches
- **THEN** el importe queda sin responder, y no es 0

#### Scenario: Un sumando en blanco

- **GIVEN** una pregunta que suma el viaje, los taxis y las comidas
- **WHEN** alguien deja en blanco los taxis
- **THEN** sale la suma del viaje y las comidas

### Requirement: Fórmulas que no se pueden calcular

No se debe (MUST NOT) poder publicar un formulario con una fórmula vacía, mal escrita, que use una pregunta que va después o que ya no existe, o cuyo resultado no sea del tipo de la pregunta. Se debe (MUST) decir qué le pasa y dónde.

#### Scenario: Una fecha por dos

- **GIVEN** una fórmula que multiplica una fecha por 2
- **WHEN** alguien abre la página de publicar
- **THEN** lee que hace falta un número y hay una fecha, con un enlace a la fórmula

#### Scenario: La pregunta está después

- **GIVEN** un importe que se calcula con las noches
- **WHEN** alguien mueve la pregunta de las noches detrás del importe
- **THEN** no se puede publicar, y se dice que depende de una pregunta que está después

### Requirement: Una fórmula sólo calcula

Una fórmula no debe (MUST NOT) poder leer otra cosa que las respuestas a las preguntas que nombra y el día en que se responde. Debe (MUST) terminar siempre, y no se debe (MUST NOT) ejecutar como un programa.

#### Scenario: Una fórmula que intenta otra cosa

- **GIVEN** una definición con una fórmula que llama a una función que no está en la lista
- **WHEN** alguien intenta guardarla o publicarla
- **THEN** no se ejecuta nada, y se dice que no hay ninguna función con ese nombre

### Requirement: Un cálculo que sólo propone

La definición debe (MUST) poder decir que el resultado de un cálculo se puede cambiar. Entonces la respuesta debe (MUST) ser la que alguien escriba, comprobada como cualquier otra, y si no escribe ninguna, lo calculado. Las condiciones y los cálculos que dependan de ella deben (MUST) usar la que valga al final.

#### Scenario: Cambiar el importe cambia lo que aparece

- **GIVEN** un importe que se propone, y una pregunta que aparece desde 300 €
- **WHEN** sale 181,50 € y alguien escribe 310 €
- **THEN** su respuesta es 310, y aparece esa pregunta

#### Scenario: Hace falta y no se puede calcular

- **GIVEN** un importe obligatorio que se propone con las noches
- **WHEN** alguien deja en blanco las noches y el importe
- **THEN** se le pide el importe

### Requirement: Una tabla de filas

Una pregunta debe (MUST) poder ser una tabla, con entre una y diez columnas, cada una con su nombre y su tipo, y con un mínimo y un máximo de filas que no pase de cien. Dos columnas no deben (MUST NOT) llamarse igual.

#### Scenario: Una columna sin nombre

- **GIVEN** una tabla con una columna sin nombre
- **WHEN** se intenta publicar
- **THEN** dice en qué columna falta, y no se publica

#### Scenario: Una columna de un tipo que no cabe

- **WHEN** se abre una definición con una columna de tipo «escala por filas»
- **THEN** dice qué columna está mal, y no se abre

### Requirement: Qué filas cuentan

Una fila en blanco debe (MUST) tratarse como si no estuviera. Una columna obligatoria lo debe (MUST) ser sólo en las filas que tienen algo. Si la tabla no es obligatoria, se debe (MUST) poder dejar entera en blanco aunque tenga un mínimo de filas.

#### Scenario: Una fila de más

- **GIVEN** una tabla con una columna obligatoria
- **WHEN** alguien rellena dos filas y deja la tercera en blanco
- **THEN** se envía, y llegan dos

#### Scenario: Menos de las que se piden

- **GIVEN** una tabla con un mínimo de tres filas, que no es obligatoria
- **WHEN** alguien rellena una
- **THEN** no se envía, y lee que hacen falta tres

### Requirement: Calcular con las filas de una tabla

Una fórmula debe (MUST) poder sumar una columna de una tabla, hacer su media, saber el mayor y el menor, y contar las filas. Una columna sola no debe (MUST NOT) valer como un número. Una fila a medias no debe (MUST NOT) impedir que se calcule con las casillas que están bien.

#### Scenario: El total de tres gastos

- **GIVEN** una tabla de gastos, y debajo una pregunta que suma sus importes
- **WHEN** alguien escribe 45,10 €, 60,20 € y deja en blanco el importe del tercero
- **THEN** sale 105,30 €

#### Scenario: Una fila sin terminar

- **GIVEN** esa misma tabla, donde el concepto es obligatorio
- **WHEN** alguien ha escrito el importe de la segunda fila, y todavía no su concepto
- **THEN** el total ya la cuenta

#### Scenario: Una tabla en blanco

- **WHEN** nadie ha rellenado ninguna fila
- **THEN** el total queda sin responder, y el número de filas es 0

### Requirement: Una columna que se calcula

Una columna de número, fecha, hora o texto debe (MUST) poder calcularse con las columnas que van antes en su misma fila y con las preguntas que van antes de la tabla. El servidor debe (MUST) repetir el cálculo al recibir la respuesta. En una fila en blanco no se debe (MUST NOT) calcular nada, y al menos una columna se debe (MUST) rellenar.

#### Scenario: Los kilómetros por su precio

- **GIVEN** una tabla de viajes donde el importe son los kilómetros por 0,26
- **WHEN** alguien envía un viaje de 120 kilómetros y dice que el importe es 500
- **THEN** se guarda 31,20

#### Scenario: Una fila en blanco no cuenta

- **GIVEN** una tabla con una columna que siempre vale 40
- **WHEN** alguien rellena la segunda fila y deja en blanco la primera
- **THEN** la respuesta tiene una sola fila

#### Scenario: Una columna que va después

- **WHEN** la fórmula de una columna usa otra que está a su derecha
- **THEN** la definición no es correcta, y dice en qué columna

### Requirement: Los estados de una solicitud en la definición

La definición de una solicitud debe (MUST) poder llevar sus estados propios, cada uno con un identificador, como cuál de los de siempre es, su nombre y qué significa. Sus textos se deben (MUST) poder traducir. Para publicarla, todos deben (MUST) tener nombre, y ninguno igual que otro.

#### Scenario: Se guarda y se vuelve a leer

- **GIVEN** la definición de una solicitud con dos maneras de aceptarla
- **WHEN** se descarga y se crea con ella otro formulario
- **THEN** tiene los mismos estados

#### Scenario: Dos con el mismo nombre

- **GIVEN** dos estados que se llaman «Concedida»
- **WHEN** alguien lo quiere publicar
- **THEN** no puede, y lee cuál está repetido

#### Scenario: El identificador de otro

- **WHEN** se lee una definición con un estado `denied` que es como `accepted`
- **THEN** no vale, y se dice dónde está el error

### Requirement: Lo que rellena la unidad en la definición

Un formulario debe (MUST) poder llevar, aparte de sus páginas, las preguntas que rellena la unidad en cada envío. Pueden depender de lo que se responde, y lo que se responde no debe (MUST NOT) poder depender de ellas. No se debe (MUST NOT) poder publicar si no hay ninguna pregunta en ese apartado, o si pide un fichero o que se acepte un texto.

#### Scenario: Al revés

- **GIVEN** una pregunta de una página que aparece según lo que ponga la unidad
- **WHEN** se intenta publicar
- **THEN** no se puede, y dice qué pregunta hay que corregir

#### Scenario: Lo que recibe quien responde

- **GIVEN** un formulario publicado con preguntas para la unidad
- **WHEN** alguien lo abre para responder
- **THEN** su navegador no recibe esas preguntas, ni traducidas

### Requirement: Para qué estados es lo que rellena la unidad

La definición debe (MUST) poder decir, en cada pregunta de la unidad, para qué estados de la solicitud es. No se debe (MUST NOT) poder publicar si alguno no existe, o si no lo pone quien revisa. Si el formulario no es una solicitud, no cuenta.

#### Scenario: Un estado que no está

- **GIVEN** una pregunta que es para un estado `granted` que el formulario no tiene
- **WHEN** alguien lo quiere publicar
- **THEN** no puede, y lee qué pregunta hay que corregir

### Requirement: Documentos en la definición

Una pregunta o un bloque debe (MUST) poder llevar hasta cinco documentos para descargar, de 10 MB como máximo cada uno y de cualquier tipo que no sea un programa. De cada uno, la definición dice qué es, el nombre de su fichero, cuánto ocupa y la huella de su contenido.

#### Scenario: Un documento que no dice qué es

- **GIVEN** una pregunta con un documento sin título
- **WHEN** se revisa el formulario
- **THEN** no se puede publicar, y dice que uno de sus documentos no dice qué es

#### Scenario: Más de cinco

- **GIVEN** dos personas que han añadido tres documentos cada una a la misma pregunta
- **WHEN** se revisa el formulario
- **THEN** se ha guardado lo de las dos, y no se puede publicar hasta que quiten uno

### Requirement: Los documentos van con la definición

El fichero de la definición debe (MUST) llevar dentro el contenido de sus documentos. Al cargarlo se comprueba que están todos, y no se crea nada si falta alguno.

#### Scenario: Llevar un formulario a otra instalación

- **GIVEN** un formulario que da un modelo para descargar
- **WHEN** se descarga su definición y se importa en otra instalación
- **THEN** allí también se puede descargar el modelo

#### Scenario: Un documento que no está

- **GIVEN** una definición que nombra un documento y no lo lleva dentro
- **WHEN** alguien la importa
- **THEN** no se crea el formulario, y dice cuál falta

### Requirement: Un horario de cada semana

Una pregunta debe (MUST) poder ser un horario: un primer día, un último y hasta 30 franjas de la semana, cada una con su día y sus horas. Debe (MUST) poder decir entre qué fechas está, qué días de la semana y a qué horas, y qué días no se cuentan y por qué. Entre los dos días no debe (MUST NOT) haber más de un año.

#### Scenario: Dos franjas que coinciden

- **GIVEN** un horario con los lunes de 10:00 a 12:00
- **WHEN** alguien añade los lunes de 11:00 a 13:00
- **THEN** no se envía, y lee que coincide con otras horas de ese día

#### Scenario: Un día que no se cuenta sin su fecha

- **GIVEN** un horario donde no se cuenta «Navidad», sin decir cuándo es
- **WHEN** se intenta publicar
- **THEN** dice que falta la fecha de «Navidad», y no se publica

### Requirement: Las fechas de un horario

Las fechas deben (MUST) salir del periodo, de sus franjas y de los días que no se contaban en la versión que se respondió. Si no sale ninguna, no se debe (MUST NOT) poder enviar. No se guardan con la respuesta.

#### Scenario: Sólo en vacaciones

- **GIVEN** un horario donde no se cuenta Semana Santa
- **WHEN** alguien pide sólo los martes de esa semana
- **THEN** no se envía, y lee que no sale ningún día

#### Scenario: Se añade un festivo después

- **GIVEN** una respuesta con 15 sesiones
- **WHEN** se publica otra versión con un festivo más
- **THEN** esa respuesta sigue teniendo 15

### Requirement: Un límite no es un resultado

El menor y el mayor de varias cosas no deben (MUST NOT) dar ningún resultado si todo lo que depende de las respuestas está en blanco, aunque en la fórmula haya también un número escrito.

#### Scenario: No pasar de una cantidad, sin nada respondido

- **GIVEN** un cálculo que es el menor entre los gastos y 600
- **WHEN** nadie ha puesto todavía los gastos
- **THEN** el cálculo no da nada
- **AND** con 800 € de gastos, da 600

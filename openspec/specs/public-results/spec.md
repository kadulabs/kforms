# public-results Specification

## Purpose

Contar a cualquiera lo que ha salido en un formulario, sin que se pueda saber qué ha respondido una persona.

## Requirements

### Requirement: Una página con los resultados

Quien creó un formulario debe (MUST) poder publicar sus resultados en una dirección que se ve sin cuenta. Debe (MUST) elegir qué preguntas se ven, y puede (MAY) escribir un texto que va al principio. Antes de publicarlos los debe (MUST) ver como
los verá cualquiera. Nadie más los debe (MUST) poder publicar, cambiar o retirar.

#### Scenario: Publicar los de una encuesta

- **GIVEN** una encuesta con veinte respuestas
- **WHEN** quien la creó marca dos preguntas y pulsa «Publicar los resultados»
- **THEN** obtiene una dirección, y cualquiera que la abra ve los gráficos de esas dos preguntas y de ninguna otra

#### Scenario: Sin marcar ninguna pregunta

- **WHEN** quien los publica no ha marcado ninguna
- **THEN** no se publican, y la página dice que falta marcar una

#### Scenario: Alguien con quien se han compartido las respuestas

- **WHEN** abre el resumen de un formulario con los resultados publicados
- **THEN** ve que lo están y su dirección, sin nada para cambiarlos

#### Scenario: Una dirección sin resultados

- **WHEN** alguien abre la de un formulario que nunca los ha publicado
- **THEN** lee que esa página no existe, como si no existiera el formulario

### Requirement: Nada que señale a nadie

Los resultados publicados no deben (MUST NOT) decir cuántas respuestas hay donde son menos de tres, ni ningún número con el que se pueda calcular que una persona, o dos, o todas, han respondido algo. No deben (MUST NOT) llevar textos,
ficheros ni datos de una persona, como su correo o su teléfono. Con menos de cinco respuestas no se deben (MUST NOT) publicar, ni enseñar una pregunta que haya respondido menos gente.

#### Scenario: Una opción que ha elegido una persona

- **GIVEN** una pregunta con catorce respuestas: nueve, cuatro y una
- **WHEN** alguien lee los resultados publicados
- **THEN** ve que la primera opción tiene nueve, que de la segunda no se dice, y que la tercera tiene menos de tres

#### Scenario: Todas las personas han dicho lo mismo

- **GIVEN** una pregunta en la que las ocho han elegido la misma opción
- **WHEN** alguien lee los resultados publicados
- **THEN** no ve cuántas la han elegido

#### Scenario: Lo escrito en «Otro»

- **GIVEN** cuatro personas que han marcado «Otro» y han escrito cuál
- **WHEN** alguien lee los resultados publicados
- **THEN** ve que son cuatro, y no lo que han escrito

#### Scenario: El número más alto

- **GIVEN** una pregunta que pide un número, y una sola persona que ha puesto 98
- **WHEN** alguien lee los resultados publicados
- **THEN** el último grupo dice desde qué número va, y no hasta cuál

#### Scenario: Cuatro respuestas

- **GIVEN** un formulario con cuatro respuestas
- **WHEN** quien lo creó mira el resumen
- **THEN** el botón para publicarlos no hace nada, y pone por qué

### Requirement: Lo publicado no cambia solo

Los resultados publicados deben (MUST) quedarse como estaban hasta que quien los publicó los actualice, y sólo se deben (MUST) poder actualizar si desde entonces han cambiado tres respuestas o más. Cambiar qué preguntas se ven no debe (MUST NOT)
servir para saltárselo.

#### Scenario: Ha llegado una más

- **GIVEN** unos resultados publicados con doce respuestas
- **WHEN** llega otra
- **THEN** la página sigue diciendo doce, y el resumen dice que ha llegado una y que se podrán actualizar con tres

#### Scenario: Cambiar qué se ve antes de tiempo

- **GIVEN** esos mismos resultados, con una respuesta más
- **WHEN** quien los publicó marca otra pregunta
- **THEN** la pregunta sale con las doce respuestas de entonces

### Requirement: Retirarlos

Quien los publicó debe (MUST) poder retirarlos en cualquier momento, también si ya no queda ninguna respuesta, y volver a publicarlos con la misma dirección.

#### Scenario: Alguien los abre después

- **GIVEN** unos resultados retirados
- **WHEN** alguien abre su dirección, o una web que los tenía dentro
- **THEN** lee que ya no están publicados y, si el formulario tiene un correo de contacto, a quién escribir

#### Scenario: El formulario va a la papelera

- **WHEN** quien lo creó lo elimina
- **THEN** sus resultados dejan de verse, y vuelven si lo recupera

### Requirement: Las notas de un cuestionario, sin decir de quién son

Con los resultados de un cuestionario se debe (MUST) poder publicar el reparto de las notas, los aciertos de cada pregunta y cuál es la correcta. Cada cosa se elige aparte y empieza sin marcar. El
reparto sólo se debe (MUST) poder publicar con diez notas o más, todas terminadas. No se debe (MUST NOT) decir la nota más alta, la más baja, ni nada con lo que se sepa la de una persona.

#### Scenario: Cuenta cómo ha ido un examen

- **GIVEN** un cuestionario cerrado con treinta notas terminadas
- **WHEN** quien lo edita marca el reparto y los aciertos, y publica
- **THEN** cualquiera que tenga la dirección ve cuántas personas hay en cada tramo y cuántas aciertan cada pregunta

#### Scenario: Falta una nota por corregir

- **GIVEN** un cuestionario con una nota a la que le falta algo
- **WHEN** alguien va a publicar los resultados
- **THEN** no puede marcar el reparto, y lee por qué

#### Scenario: Nadie ha marcado la correcta

- **WHEN** alguien abre los resultados publicados
- **THEN** ni en la página ni en lo que recibe su navegador está cuál es la correcta

#### Scenario: El formulario sigue abierto

- **WHEN** quien lo edita va a marcar cuál es la correcta
- **THEN** lee que quien no haya respondido la sabrá antes

#### Scenario: Se corrige algo después de publicar

- **GIVEN** unas notas publicadas, y ninguna respuesta nueva
- **WHEN** se corrige una respuesta y se vuelve a publicar
- **THEN** el reparto es el de las notas de ahora

### Requirement: Las horas, sin decir la de nadie

De una pregunta de hora no se debe (MUST NOT) publicar la primera ni la última. Los tramos de los extremos se deben (MUST) juntar hasta que haya al menos tres personas. Al elegir qué se publica, estas preguntas deben (MUST) empezar sin marcar.

#### Scenario: Alguien llega antes que nadie

- **GIVEN** una persona que llega a las 09:00, cinco a las 10:00 y cuatro a las 11:00
- **WHEN** alguien lee los resultados publicados
- **THEN** ve que seis llegan a las «10:00 o antes», y no que una llega a las 09:00

### Requirement: Lo que se acepta no es un resultado

Las preguntas para aceptar un texto no se deben (MUST NOT) publicar ni proyectar: no dicen lo que piensa nadie.

#### Scenario: Elegir qué se publica

- **GIVEN** un formulario que pide aceptar unas normas
- **WHEN** alguien elige qué se publica
- **THEN** esa pregunta no se puede marcar, y pone por qué

### Requirement: Casi todo el mundo ha elegido lo mismo

Si en una pregunta cada persona puede elegir varias opciones, no se debe (MUST NOT) decir cuántas han elegido una cuando la han dejado sin elegir menos de tres.

#### Scenario: Sólo falta una persona

- **GIVEN** una pregunta con varias opciones que han respondido catorce personas, y una opción que han elegido trece
- **WHEN** alguien lee los resultados publicados
- **THEN** de esa opción pone que no se dice

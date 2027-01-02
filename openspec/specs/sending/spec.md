# sending Specification

## Purpose

Qué pasa al enviar un formulario: cómo sabe la persona que ha llegado, qué se comprueba y se guarda, y cómo se frenan los abusos.

## Requirements

### Requirement: Saber que ha llegado

Al enviar, la persona debe (MUST) ver un número que identifica su respuesta, con la fecha y la hora del servidor, y poder imprimirlo. El número
no debe (MUST NOT) decir cuántas respuestas hay.

#### Scenario: Un envío normal

- **GIVEN** alguien que está revisando un formulario bien rellenado
- **WHEN** pulsa «Enviar»
- **THEN** ve el número, la fecha y la hora
- **AND** al recargar la página los sigue viendo

#### Scenario: Abrir esa página sin haber enviado nada

- **WHEN** alguien abre la dirección de la página del número sin haber enviado
- **THEN** llega al formulario

### Requirement: Una respuesta no se pierde ni se repite

Si un envío falla, lo escrito debe (MUST) seguir en su sitio, y se debe (MUST) poder repetir. Repetirlo no debe (MUST NOT) crear otra respuesta.

#### Scenario: Se corta la conexión después de llegar

- **GIVEN** un envío que ha llegado al servidor, pero cuya respuesta no ha llegado al navegador
- **WHEN** la persona vuelve a pulsar «Enviar»
- **THEN** ve el número de la primera vez, y sólo hay una respuesta guardada

#### Scenario: No hay conexión

- **WHEN** alguien pulsa «Enviar» sin conexión
- **THEN** la página dice que no se ha enviado, y que lo escrito sigue ahí

#### Scenario: Cambiar algo después de un fallo

- **GIVEN** un envío que ha fallado
- **WHEN** la persona cambia una respuesta y vuelve a enviar
- **THEN** se guarda lo que ha cambiado

### Requirement: El servidor lo comprueba todo

El servidor debe (MUST) comprobar cada respuesta como lo hace el navegador, contra la versión del formulario que se abrió. Si algo está mal, no
debe (MUST NOT) guardar nada. Ninguna respuesta debe (MUST NOT) tardar tanto en comprobarse que el servidor deje de atender a las demás personas.

#### Scenario: Una petición preparada a mano

- **WHEN** alguien envía una respuesta que no vale, o a una pregunta que no existe
- **THEN** se rechaza, y no se guarda nada

#### Scenario: Una respuesta enorme

- **WHEN** alguien envía un texto con cientos de miles de espacios, o una tabla con más filas de las que caben
- **THEN** se contesta en menos de un segundo

#### Scenario: El formulario cambia mientras se rellena

- **GIVEN** alguien que abrió la versión 1 de un formulario
- **WHEN** se publica la versión 2, y después esa persona envía
- **THEN** la respuesta se acepta, y queda unida a la versión 1

### Requirement: Freno a los abusos

Debe (MUST) haber un límite de envíos de cada persona que ha entrado con su cuenta, otro desde cada red para las demás, y otro a cada formulario, que dejen responder a la vez a un aula entera. Al formulario sólo le debe (MUST) contar lo que se guarda. No se debe (MUST NOT) guardar desde qué dirección se envía, ni pedir más datos por esto.

#### Scenario: Demasiados envíos

- **WHEN** desde una red se pasa el límite
- **THEN** el siguiente se rechaza, y la página dice que se espere unos minutos, con lo escrito en su sitio

#### Scenario: Un examen en el campus

- **GIVEN** un campus que sale a Internet con una sola dirección, desde la que ya se ha pasado el límite
- **WHEN** envía su examen alguien que ha entrado con su cuenta
- **THEN** se guarda

#### Scenario: Alguien envía miles de respuestas que no valen

- **WHEN** desde muchas redes llegan a un formulario respuestas que se rechazan
- **THEN** las demás personas pueden enviar la suya

### Requirement: Las respuestas no salen de la base de datos

El registro del servidor no debe (MUST NOT) tener nada de lo que alguien ha respondido, tampoco si falla al guardarlo.

#### Scenario: La base de datos falla

- **WHEN** falla al guardar una respuesta
- **THEN** el registro dice qué ha fallado, y no tiene nada de la respuesta

### Requirement: Si se cierra mientras se rellena

Una respuesta que llega a un formulario cerrado no se debe (MUST NOT) guardar, y se debe (MUST) decir. Lo escrito debe (MUST) seguir en el navegador.

#### Scenario: Se cierra antes de enviar

- **GIVEN** alguien que está rellenando un formulario
- **WHEN** se cierra, y después pulsa «Enviar»
- **THEN** se le dice que ya no recibe respuestas y que la suya no se ha enviado
- **AND** lo escrito sigue ahí

#### Scenario: Ya había llegado

- **GIVEN** una respuesta que llegó, pero cuyo número no llegó al navegador
- **WHEN** el formulario se cierra y la persona vuelve a pulsar «Enviar»
- **THEN** ve el número de la primera vez

### Requirement: Lo que dice quien pregunta al terminar

Quien creó un formulario debe (MUST) poder escribir lo que se lee después de enviarlo, y decidir si se ofrece enviar otra respuesta. Ese mensaje no se debe (MUST NOT)
enseñar a quien no ha enviado nada.

#### Scenario: Con mensaje al terminar

- **GIVEN** un formulario con el mensaje «Te contestaremos en dos días»
- **WHEN** alguien lo envía
- **THEN** lee que ha llegado, ese mensaje y su número

#### Scenario: Enviar otra respuesta

- **GIVEN** un formulario que ofrece enviar otra
- **WHEN** alguien lo envía y pulsa «Enviar otra respuesta»
- **THEN** tiene el formulario en blanco, y lo que envíe es otra respuesta con otro número

#### Scenario: Otra, con una por persona

- **GIVEN** un formulario de una respuesta por persona
- **WHEN** quien lo creó abre sus ajustes
- **THEN** no puede elegir que se ofrezca otra, y lee por qué

### Requirement: Quedarse con lo respondido

Al terminar, quien responde debe (MUST) poder imprimir, o guardar en un PDF, lo que ha respondido. Al salir de esa página, no debe (MUST NOT) quedar en el navegador.

#### Scenario: Imprimir después de enviar

- **WHEN** alguien envía un formulario e imprime la página
- **THEN** en el papel están el título, el número, la fecha y cada pregunta con su respuesta

#### Scenario: Un ordenador que usan varias personas

- **GIVEN** alguien que ha enviado un formulario y ha vuelto al inicio
- **WHEN** otra persona vuelve atrás en el mismo navegador
- **THEN** no puede leer lo que se respondió

### Requirement: Una copia por correo

Quien creó un formulario que pide la cuenta debe (MUST) poder elegir que quien responde reciba por correo una copia, con el número, la fecha y la hora, el mensaje al
terminar y lo que ha respondido. Al principio no se debe (MUST NOT) enviar. Sólo debe (MUST) ir a la dirección comprobada de su cuenta.

#### Scenario: La recibe

- **GIVEN** un formulario que envía una copia
- **WHEN** alguien lo envía
- **THEN** lee a qué dirección va, y le llega

#### Scenario: Una copia, sin la cuenta

- **GIVEN** un formulario que puede responder cualquiera, o que es anónimo
- **WHEN** quien lo creó abre sus ajustes
- **THEN** no puede elegir que se envíe una copia, y lee por qué

#### Scenario: El servidor de correo no contesta

- **GIVEN** una respuesta que ya se ha guardado
- **WHEN** no se puede enviar su copia
- **THEN** se intenta otra vez más tarde, y llega una sola vez

### Requirement: En el idioma en que se respondió

La página de después de enviar y la copia por correo deben (MUST) estar en el idioma en que la persona estaba leyendo el formulario.

#### Scenario: La copia, en inglés

- **GIVEN** un formulario en varios idiomas que envía una copia
- **WHEN** alguien lo responde en inglés
- **THEN** recibe en inglés el asunto, el texto, las preguntas y las opciones que eligió

### Requirement: El mensaje al terminar, en el idioma de quien responde

Lo que quien pregunta dice al terminar debe (MUST) leerse en el idioma en que se ha respondido, también en la copia por correo. Si no está traducido, se debe (MUST) leer en el idioma original del formulario.

#### Scenario: Está en inglés

- **GIVEN** un formulario que se ofrece en inglés, con su mensaje traducido
- **WHEN** alguien lo responde en inglés
- **THEN** lee en inglés el mensaje de quien pregunta, en la página y en la copia

#### Scenario: Falta en catalán

- **GIVEN** un formulario que se ofrece en catalán, con el mensaje sólo en castellano
- **WHEN** alguien lo responde en catalán
- **THEN** lee el mensaje en castellano, y un lector de pantalla lo dice con la voz de ese idioma

### Requirement: Cuándo se empezó lo dice el reloj del servidor

El navegador debe (MUST) decir cuánto hace que se abrió el formulario, y no a qué hora. Abrirlo sin enviar nada no debe (MUST NOT) dejar ningún rastro en el servidor.

#### Scenario: Se deja a medias

- **GIVEN** alguien que abre un formulario, escribe algo y cierra la página
- **WHEN** vuelve al día siguiente y lo envía
- **THEN** la respuesta consta como empezada el día anterior

#### Scenario: Un reloj que va mal

- **GIVEN** un ordenador con la hora mal puesta
- **WHEN** se envía una respuesta desde él
- **THEN** la hora a la que consta como empezada es anterior a la de su envío

### Requirement: El servidor repite el cálculo

Al recibir una respuesta, también cuando se cambia una ya enviada, el servidor debe (MUST) calcular de nuevo cada resultado y guardar el suyo. El que llega no se debe (MUST NOT) tener en cuenta, salvo que sea sólo una propuesta. Si depende del día, debe (MUST) ser el día en que se envió por primera vez.

#### Scenario: Alguien envía otro importe

- **GIVEN** un importe que con 3 noches es 181,5
- **WHEN** llega por la API una respuesta con 3 noches y un importe de 1
- **THEN** se guarda 181,5

#### Scenario: Se cambia diez días después

- **GIVEN** una fecha que se calcula como 30 días después del día en que se responde
- **WHEN** alguien cambia su respuesta diez días después de enviarla
- **THEN** esa fecha sigue siendo la misma

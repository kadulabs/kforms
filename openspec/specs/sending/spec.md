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
debe (MUST NOT) guardar nada.

#### Scenario: Una petición preparada a mano

- **WHEN** alguien envía una respuesta que no vale, o a una pregunta que no existe
- **THEN** se rechaza, y no se guarda nada

#### Scenario: El formulario cambia mientras se rellena

- **GIVEN** alguien que abrió la versión 1 de un formulario
- **WHEN** se publica la versión 2, y después esa persona envía
- **THEN** la respuesta se acepta, y queda unida a la versión 1

### Requirement: Freno a los abusos

Debe (MUST) haber un límite de envíos desde cada red, y otro a cada formulario, que dejen responder a la vez a un aula entera. No se debe
(MUST NOT) guardar desde qué dirección se envía, ni pedir más datos por esto.

#### Scenario: Demasiados envíos

- **WHEN** desde una red se pasa el límite
- **THEN** el siguiente se rechaza, y la página dice que se espere unos minutos, con lo escrito en su sitio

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

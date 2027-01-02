# Cambios

## MODIFIED Requirements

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

# Cambios

## MODIFIED Requirements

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

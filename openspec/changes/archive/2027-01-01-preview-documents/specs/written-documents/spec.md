# Cambios

## ADDED Requirements

### Requirement: Ver cómo queda un documento

Mientras se escribe un documento, quien edita el formulario debe (MUST) poder verlo como se leerá, con lo que acaba de escribir y sin publicar nada. Los datos son inventados o, si puede ver las respuestas, los de una de las cinco últimas. Puede elegir en qué estado está la solicitud y en qué idioma se lee.

#### Scenario: Antes de publicar

- **GIVEN** un formulario que nadie ha respondido
- **WHEN** quien lo escribe pulsa **Cómo queda** en un documento
- **THEN** ve la hoja con algo inventado en cada uno de sus datos

#### Scenario: Con una respuesta que ha llegado

- **GIVEN** un documento que dice «Puede ir a {ciudad}» y alguien que respondió «Lisboa»
- **WHEN** elige esa respuesta en **Con qué datos**
- **THEN** pone «Puede ir a Lisboa», y de la respuesta no cambia nada

#### Scenario: Traducido

- **GIVEN** un documento traducido al inglés
- **WHEN** elige ese idioma
- **THEN** lo lee en inglés, también la fecha y el pie

### Requirement: Datos que no saldrán

Si un documento lleva el nombre o el correo de quien responde y el formulario no los sabe, porque no pide la cuenta o porque es anónimo, el editor debe (MUST) decirlo mientras se escribe.

#### Scenario: Sin pedir la cuenta

- **GIVEN** un formulario que se responde sin cuenta
- **WHEN** alguien pone en un documento el nombre de quien responde
- **THEN** lee que no saldrá, y dónde se cambia

### Requirement: Lo que falta en un borrador

En un documento que todavía no lee quien respondió, lo que la unidad tiene que rellenar para resolver la solicitud, y está en blanco, debe (MUST) verse con su nombre entre corchetes.

#### Scenario: Falta el importe

- **GIVEN** un certificado que dice «una ayuda de {importe} para viajar», y el importe sin rellenar
- **WHEN** la unidad abre el borrador
- **THEN** pone «una ayuda de [Importe concedido] para viajar»

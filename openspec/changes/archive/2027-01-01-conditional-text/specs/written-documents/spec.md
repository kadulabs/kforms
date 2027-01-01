# Cambios

## ADDED Requirements

### Requirement: Frases con condición

Una frase de un documento debe (MUST) poder salir sólo con unas respuestas, las mismas que se pueden pedir para que aparezca una pregunta. Si no se cumplen, no debe (MUST NOT) salir, ni dejar un hueco ni una línea en blanco. Mientras se escribe, la condición se lee delante de la frase.

#### Scenario: Ir a otro país

- **GIVEN** un permiso con la frase «Pide el visado», que sale sólo si en «País» se responde «Otro»
- **WHEN** alguien responde «Portugal»
- **THEN** su permiso no dice nada del visado, y no tiene ninguna línea vacía en ese sitio

#### Scenario: Seleccionarla y decir cuándo

- **GIVEN** el texto de un documento en el editor
- **WHEN** quien lo escribe selecciona una frase, pulsa «Sólo si…» y elige la pregunta y la respuesta
- **THEN** delante de la frase se lee «Sólo si País es Otro»

#### Scenario: Escribir detrás

- **GIVEN** una frase con condición al final de una línea
- **WHEN** alguien sigue escribiendo justo detrás
- **THEN** lo nuevo sale siempre

#### Scenario: La pregunta ya no está

- **GIVEN** una frase que depende de una pregunta
- **WHEN** se elimina esa pregunta
- **THEN** la frase se ve en rojo, y el formulario no se puede publicar hasta que se corrija

### Requirement: Frases con condición en cada idioma

Una traducción debe (MUST) tener las mismas frases con condición que el original. Si falta o sobra alguna, el formulario no se debe (MUST NOT) publicar: alguien leería en otro idioma algo que no es para él.

#### Scenario: Falta en la traducción

- **GIVEN** un permiso traducido al inglés, con una frase con condición sólo en el original
- **WHEN** se quiere publicar
- **THEN** se dice que en inglés no salen las mismas frases, y se lleva a esa traducción

### Requirement: Lo que depende de la unidad

Para quien respondió, una frase que depende de una pregunta de la unidad que todavía no puede leer debe (MUST) escribirse como si estuviera sin responder.

#### Scenario: Todavía no se ha resuelto

- **GIVEN** una frase que sale si el importe concedido es 500 € o más, y un importe de 600 € en una solicitud sin resolver
- **WHEN** quien la envió abre el documento
- **THEN** la frase no sale

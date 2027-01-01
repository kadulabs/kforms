# written-documents Specification

## Purpose

Escribir una vez un certificado, una autorización o un resguardo, y que cada envío tenga el suyo con sus datos.

## Requirements

### Requirement: Escribir un documento en el formulario

Quien edita un formulario debe (MUST) poder escribir en él hasta diez documentos, con formato y listas, y poner donde quiera lo que se responda a una pregunta, lo que rellene la unidad, y el número, la fecha, la persona, el estado o todas las respuestas del envío. Cada dato se ve con su nombre y es una sola pieza.

#### Scenario: Poner un dato

- **GIVEN** un documento que dice «Puede ir a»
- **WHEN** pulsa **Dato**, busca «ciu» y elige «Ciudad»
- **THEN** «Ciudad» está en el texto, y con una sola pulsación se borra entera

#### Scenario: Con el teclado

- **WHEN** alguien que no usa el ratón abre la barra, escribe parte del nombre y pulsa Intro
- **THEN** el dato está donde escribía, y puede seguir escribiendo

#### Scenario: Una pregunta que ya no está

- **GIVEN** un documento con el dato de una pregunta
- **WHEN** se elimina esa pregunta
- **THEN** el hueco lo dice, y no se puede publicar hasta que se quita

### Requirement: Cada envío tiene los suyos

Cada documento debe (MUST) escribirse con lo que se respondió en ese envío y con el texto de la última versión publicada, cada vez que se abre. Las fechas van en letra. Una tabla sola en su línea sale como una tabla. Lleva el nombre de la universidad, y el número y la fecha del envío.

#### Scenario: Con los datos puestos

- **GIVEN** un documento que dice «Puede ir a {ciudad} el {día}»
- **WHEN** se abre el de alguien que respondió «Lisboa» y el 15/03/2027
- **THEN** pone «Puede ir a Lisboa el 15 de marzo de 2027»

#### Scenario: Algo que no se respondió

- **GIVEN** una línea que sólo tiene el dato de una pregunta que no es obligatoria
- **WHEN** alguien no la respondió
- **THEN** en su documento no está esa línea

#### Scenario: Se corrige una falta

- **GIVEN** un envío de ayer
- **WHEN** se corrige el texto del documento y se publica
- **THEN** el documento de ese envío sale corregido

### Requirement: Quién lee cada documento

Quien ve las respuestas debe (MUST) poder leerlos todos. Quien respondió, sólo los que no son para la unidad y, en una solicitud, los que son para el estado en que está. De los demás no debe (MUST NOT) recibir nada, ni siquiera que existen.

#### Scenario: Cuando se acepta

- **GIVEN** una autorización que es sólo para «Aceptada»
- **WHEN** se acepta una solicitud
- **THEN** quien la envió la encuentra en la página de lo que envió, y antes no estaba

#### Scenario: Mientras no está resuelta

- **GIVEN** la misma solicitud, todavía por revisar
- **WHEN** la abre quien ve las respuestas
- **THEN** puede leer la autorización, y pone que es un borrador

#### Scenario: Un documento de la unidad

- **GIVEN** un resumen que es sólo para la unidad
- **WHEN** quien respondió escribe su dirección
- **THEN** ve lo mismo que con uno que no existe

### Requirement: Leerlo sin cuenta

Si un formulario da algún documento a quien responde, quien lo envía sin su cuenta debe (MUST) recibir un enlace para volver a leerlo.

#### Scenario: Otro día sin cuenta

- **GIVEN** alguien que respondió sin cuenta y guardó su enlace
- **WHEN** lo abre al día siguiente
- **THEN** lee lo que respondió y sus documentos

### Requirement: Imprimir un documento

Cada documento debe (MUST) poder imprimirse o guardarse en PDF desde su página, y en el papel sólo está el documento.

#### Scenario: Guardarlo en PDF

- **WHEN** alguien pulsa **Imprimir o guardar en PDF**
- **THEN** sale el documento en hojas de papel, sin los botones ni los avisos, y cada hoja tiene su número

### Requirement: Documentos en varios idiomas

El título y el texto de un documento deben (MUST) poder traducirse como los demás textos del formulario. Quien respondió lo lee en el idioma de la página, si está traducido y, si no, en el original.

#### Scenario: En inglés

- **GIVEN** un documento traducido al inglés
- **WHEN** lo abre alguien que respondió en inglés
- **THEN** lo lee en inglés, con las fechas escritas como en ese idioma

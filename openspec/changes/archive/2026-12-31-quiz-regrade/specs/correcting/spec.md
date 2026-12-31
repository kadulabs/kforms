# Cambios

## ADDED Requirements

### Requirement: Volver a corregir al cambiar la respuesta correcta

Al publicar un cuestionario en el que ha cambiado una respuesta correcta y que ya tiene respuestas, se debe (MUST) poder elegir entre corregirlas otra vez y dejarlas como están. Antes de elegir se debe (MUST) leer cuántas notas suben y cuántas bajan. Los puntos que ha puesto una persona no deben (MUST NOT) cambiar.

#### Scenario: La correcta estaba equivocada

- **GIVEN** un cuestionario con 30 respuestas, y en el borrador otra respuesta correcta
- **WHEN** quien edita abre la página de publicar
- **THEN** lee cuál era y cuál es ahora, cuántas notas suben y cuántas bajan, y puede elegir

#### Scenario: Se corrigen otra vez

- **GIVEN** alguien que había puesto lo que ahora es correcto
- **WHEN** se publica con «Corregirlas otra vez»
- **THEN** tiene los puntos de esa pregunta, aunque respondiera una versión anterior

#### Scenario: Se dejan como están

- **GIVEN** alguien que había puesto lo que ahora es correcto
- **WHEN** se publica con «Dejarlas como están»
- **THEN** conserva la nota que tenía, y quien responda después lo mismo tiene los puntos

#### Scenario: Alguien ya había puesto los puntos

- **GIVEN** una respuesta con los puntos puestos por una persona
- **WHEN** se publica con «Corregirlas otra vez»
- **THEN** conserva esos puntos

#### Scenario: La correcta es una opción nueva

- **GIVEN** una pregunta a la que se le añade una opción, que pasa a ser la única correcta
- **WHEN** quien edita abre la página de publicar
- **THEN** no se ofrece corregir otra vez, porque nadie la pudo elegir

### Requirement: Decir a quien le cambia la nota que tiene otra

Al volver a corregir se debe (MUST) poder avisar por correo a quien le cambia la nota y ya la podía leer entera. El correo no debe (MUST NOT) decir la nota. No se debe (MUST NOT) avisar a quien tiene la misma.

#### Scenario: Una nota ya publicada baja

- **GIVEN** una persona que ya ha leído su nota, y a la que le baja al corregir otra vez
- **WHEN** se publica con «Decírselo por correo»
- **THEN** recibe un correo que dice que su nota es otra, con el enlace para leerla

### Requirement: Ver qué notas han cambiado

En la tabla de un cuestionario se debe (MUST) poder ver sólo las notas que han cambiado porque ahora es correcta otra respuesta, con la que tenían antes.

#### Scenario: Después de corregir otra vez

- **GIVEN** un cuestionario en el que han cambiado 26 notas
- **WHEN** quien ve las respuestas pulsa «Han cambiado»
- **THEN** ve esas 26, y al lado de cada nota la que tenía

# Cambios

## MODIFIED Requirements

### Requirement: Lo que se está revisando no cambia

Si se puede cambiar lo enviado, en una solicitud se debe (MUST) poder sólo mientras nadie la haya empezado a revisar. Después debe (MUST) decir que ya no se puede, salvo que se haya pedido que se corrija.

#### Scenario: La empiezan a revisar mientras la cambia

- **GIVEN** alguien que está cambiando una solicitud recibida
- **WHEN** la ponen en revisión, y después pulsa «Enviar»
- **THEN** no cambia nada, y lee que ya no se puede cambiar

## ADDED Requirements

### Requirement: Corregir una solicitud

Quien envió una solicitud que hay que corregir debe (MUST) poder hacerlo una vez, hasta el último día, con su cuenta o con su enlace, aunque el formulario esté cerrado. Debe (MUST) leer en su idioma qué hay que corregir junto a cada pregunta, y tener las preguntas que respondió. Puede cambiar también lo demás, y explicar lo que no puede corregir.

#### Scenario: Con el enlace

- **GIVEN** alguien sin cuenta a quien se le ha pedido una factura
- **WHEN** abre su enlace, la adjunta y envía
- **THEN** su solicitud tiene el mismo número y vuelve a estar en revisión

#### Scenario: No la tiene

- **GIVEN** alguien a quien se le pide un documento que no existe
- **WHEN** no cambia nada, explica por qué y envía
- **THEN** la solicitud vuelve a estar en revisión con su explicación

#### Scenario: Ni cambia nada ni explica nada

- **WHEN** alguien envía la solicitud tal como estaba
- **THEN** no se envía, y lee qué puede hacer

#### Scenario: El formulario tiene ahora otras preguntas

- **GIVEN** un formulario que se ha publicado otra vez después de enviar la solicitud
- **WHEN** quien la envió la corrige
- **THEN** ve las preguntas que respondió, y no las nuevas

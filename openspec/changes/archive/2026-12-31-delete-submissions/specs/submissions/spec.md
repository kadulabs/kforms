# submissions

## ADDED Requirements

### Requirement: Eliminar una respuesta

Quien creó el formulario debe (MUST) poder eliminar una respuesta, después de confirmarlo. Con ella se deben (MUST) borrar sus ficheros, y no debe (MUST NOT) quedar nada de lo que ponía. Quien sólo ve las respuestas no debe
(MUST NOT) poder eliminarlas.

#### Scenario: Una de prueba

- **GIVEN** un formulario con dos respuestas, y una es de prueba
- **WHEN** quien lo creó la abre, pulsa «Eliminar» y lo confirma
- **THEN** vuelve a la tabla, donde queda la otra
- **AND** lee qué número se ha eliminado

#### Scenario: Se arrepiente

- **WHEN** quien lo creó pulsa «Eliminar», y después «Cancelar» o la tecla Escape
- **THEN** la respuesta sigue ahí

#### Scenario: Una por persona

- **GIVEN** un formulario que admite una respuesta por persona, y alguien que ya ha respondido con su nombre
- **WHEN** se elimina su respuesta
- **THEN** esa persona puede volver a responder

#### Scenario: Una por persona, y anónimo

- **GIVEN** un formulario anónimo que admite una respuesta por persona
- **WHEN** alguien va a eliminar una
- **THEN** lee que quien la envió no podrá volver a responder, porque no se sabe quién es

### Requirement: Eliminar todas las respuestas

Quien creó el formulario debe (MUST) poder eliminarlas todas a la vez, escribiendo cuántas son. No se debe (MUST NOT) eliminar ninguna que no se le haya contado. El formulario y sus ajustes deben (MUST) quedarse como estaban.

#### Scenario: Empieza otro curso

- **GIVEN** un formulario con 128 respuestas
- **WHEN** quien lo creó va a Ajustes, pulsa «Eliminar las 128 respuestas» y escribe 128
- **THEN** no queda ninguna, y el formulario sigue recibiendo respuestas

#### Scenario: Escribe otro número

- **WHEN** quien lo creó escribe un número que no es el de respuestas
- **THEN** no se elimina ninguna, y lee cuál tiene que escribir

#### Scenario: Llegan otras mientras lo decide

- **GIVEN** quien lo creó, que ha escrito 128 y todavía no ha pulsado
- **WHEN** llegan tres respuestas más, y después pulsa
- **THEN** no se elimina ninguna, y lee que han llegado tres más
- **AND** para eliminarlas tiene que escribir 131

### Requirement: Saber quién ha eliminado respuestas

Quien creó el formulario debe (MUST) poder ver quién ha eliminado respuestas, cuándo y cuántas, con su número si fue una. No debe (MUST NOT) quedar apuntado qué ponía ni quién la había enviado.

#### Scenario: Falta una

- **GIVEN** un formulario del que se eliminó una respuesta hace un mes
- **WHEN** quien lo creó abre Ajustes
- **THEN** lee quién la eliminó, qué día y qué número tenía

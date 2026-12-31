## ADDED Requirements

### Requirement: Empezar con una plantilla

La página para crear un formulario debe (MUST) ofrecer las plantillas que trae el programa, agrupadas por para qué son, y decir de cada una cuántas preguntas tiene. Una plantilla se debe (MUST) poder probar como quien
la responde antes de usarla, sin que nada de lo que se escriba se envíe ni se guarde. Al usarla se crea un borrador con todo lo que tiene la plantilla y el título que se haya puesto. Lo que tiene que escribir cada
persona debe (MUST) estar entre corchetes.

#### Scenario: Con una plantilla

- **GIVEN** una persona que puede crear formularios
- **WHEN** elige «Encuesta de satisfacción», le pone el título «Qué te ha parecido la biblioteca» y la usa
- **THEN** llega al editor, con las preguntas de la plantilla y ese título
- **AND** el formulario es suyo y no está publicado

#### Scenario: Probar una plantilla

- **GIVEN** la página de una plantilla
- **WHEN** alguien la rellena y la envía
- **THEN** ve lo que vería quien responde, con un número de ejemplo
- **AND** no se ha enviado nada, y no hay ningún formulario nuevo

#### Scenario: Una plantilla que no existe

- **WHEN** alguien abre la dirección de una plantilla que no hay
- **THEN** llega a la página para crear un formulario

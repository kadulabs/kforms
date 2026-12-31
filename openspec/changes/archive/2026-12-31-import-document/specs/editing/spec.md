## ADDED Requirements

### Requirement: Empezar con un documento

La página para crear un formulario debe (MUST) aceptar un documento de Word (`.docx`) o un PDF de hasta 10 MB y buscar en él títulos, preguntas, opciones, tablas y escalas. El documento no debe (MUST NOT) salir del
navegador.

#### Scenario: Con un documento de Word

- **GIVEN** un documento con el título «Encuesta sobre el comedor» y cuatro preguntas numeradas
- **WHEN** alguien lo elige en «Crear formulario»
- **THEN** ve la lista de las cuatro preguntas, cada una con sus opciones y su tipo
- **AND** al servidor no ha llegado nada

#### Scenario: Al soltarlo en la página

- **WHEN** alguien suelta un PDF en cualquier parte de «Crear formulario»
- **THEN** pasa lo mismo que al elegirlo

### Requirement: Revisar lo que se ha entendido

Antes de crear el formulario se debe (MUST) enseñar lo que se ha entendido del documento. De cada pregunta se debe (MUST) poder cambiar el tipo y se debe (MUST) poder quitar, y recuperar después. Lo que no está claro se
debe (MUST) señalar con su motivo, sin impedir que se cree el formulario.

#### Scenario: Una pregunta que no está clara

- **GIVEN** un documento con una pregunta con cuadros, que no dice cuántos se pueden marcar
- **WHEN** alguien lo elige
- **THEN** esa pregunta está resaltada, y dice que no se sabe si se puede marcar más de una
- **AND** al elegir «Varias opciones» deja de estarlo

#### Scenario: Crear el formulario

- **GIVEN** la lista de lo que se ha entendido, con una pregunta quitada
- **WHEN** alguien pulsa «Crear»
- **THEN** llega al editor, con un borrador que tiene las demás preguntas y los títulos del documento

### Requirement: Un documento que no se puede leer

Si de un documento no sale ninguna pregunta, la página debe (MUST) decir por qué y qué se puede hacer, y dejar elegir otro.

#### Scenario: Un PDF escaneado

- **WHEN** alguien elige un PDF que sólo tiene fotos de las páginas
- **THEN** lee que no tiene texto, y que pruebe con el Word del que salió

#### Scenario: Un documento sin preguntas

- **WHEN** alguien elige un documento en el que no se reconoce ninguna pregunta
- **THEN** lee qué se busca en él
- **AND** no se ha creado ningún formulario

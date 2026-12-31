# Cambios

## ADDED Requirements

### Requirement: Un formulario que pide datos y no dice para qué

Antes de publicar se debe (MUST) avisar si el formulario pide datos de quien responde y no dice para qué son o cuánto tiempo se guardan. Pide datos si tiene una pregunta de correo o de fichero, si el nombre de alguna es el de un dato de una persona o si apunta la cuenta de quien responde. Debe (MUST) llevar al sitio en el que se escribe. No debe (MUST NOT) impedir publicar.

#### Scenario: Una inscripción

- **GIVEN** un borrador con las preguntas «Nombre y apellidos» y «Teléfono», que no dice para qué son
- **WHEN** quien lo creó abre «Publicar»
- **THEN** lee que pide esos datos y qué falta por decir, con un enlace para escribirlo
- **AND** lo puede publicar

#### Scenario: Falta una de las dos cosas

- **GIVEN** ese borrador, que ya dice para qué son los datos
- **WHEN** quien lo creó abre «Publicar»
- **THEN** lee que falta cuánto tiempo se guardan

#### Scenario: Una encuesta anónima

- **GIVEN** un borrador anónimo que sólo pregunta una opinión y el «Nombre de la asignatura»
- **WHEN** quien lo creó abre «Publicar»
- **THEN** no lee ningún aviso sobre los datos

# form-definition

## ADDED Requirements

### Requirement: Descargar la definición

Quien creó un formulario debe (MUST) poder descargar su definición en un fichero, sin respuestas. Debe (MUST) decir lo mismo que el editor, y escribirse
siempre en el mismo orden.

#### Scenario: Ida y vuelta por un fichero

- **GIVEN** un formulario con todos los tipos de pregunta
- **WHEN** alguien descarga su definición y crea otro formulario con ella
- **THEN** los dos tienen las mismas páginas, preguntas y opciones

### Requirement: Al menos una página

Un formulario debe (MUST) tener al menos una página, también cuando está a medias.

#### Scenario: Un fichero sin páginas

- **WHEN** se lee un documento con la lista de páginas vacía
- **THEN** no se acepta, y se dice que hace falta una

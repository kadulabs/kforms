# Cambios

## ADDED Requirements

### Requirement: Una tabla en papel

En la hoja en blanco, una tabla debe (MUST) tener filas para escribir a mano, y decir cuántas se pueden rellenar, qué opciones hay en cada columna y qué hacer si faltan filas.

#### Scenario: Hasta veinte gastos

- **GIVEN** una tabla con un máximo de veinte filas
- **WHEN** alguien imprime el formulario en blanco
- **THEN** hay seis filas, y lee que puede rellenar veinte y que siga en otra hoja si le faltan

## MODIFIED Requirements

### Requirement: Un enlace con respuestas

Quien creó un formulario debe (MUST) poder hacer un enlace que lleve respondidas las preguntas que elija, menos las de adjuntar un fichero, las tablas, las que se calculan y las de aceptar un texto. Las respuestas no deben (MUST NOT) llegar al servidor al abrirlo. Antes de copiarlo se debe (MUST) avisar de
que lo que lleva se puede leer.

#### Scenario: Uno para cada sitio

- **GIVEN** un formulario que pregunta en qué mostrador se está
- **WHEN** quien lo creó añade esa pregunta y elige «Norte»
- **THEN** tiene un enlace y un código QR con el mostrador ya puesto

#### Scenario: No cabe en un código

- **GIVEN** un enlace con un texto de varias páginas
- **WHEN** quien creó el formulario busca su código QR
- **THEN** lee que es demasiado largo, y puede copiar el enlace

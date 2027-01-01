# Cambios

## ADDED Requirements

### Requirement: Documentos en la definición

Una pregunta o un bloque debe (MUST) poder llevar hasta cinco documentos para descargar, de 10 MB como máximo cada uno y de cualquier tipo que no sea un programa. De cada uno, la definición dice qué es, el nombre de su fichero, cuánto ocupa y la huella de su contenido.

#### Scenario: Un documento que no dice qué es

- **GIVEN** una pregunta con un documento sin título
- **WHEN** se revisa el formulario
- **THEN** no se puede publicar, y dice que uno de sus documentos no dice qué es

#### Scenario: Más de cinco

- **GIVEN** dos personas que han añadido tres documentos cada una a la misma pregunta
- **WHEN** se revisa el formulario
- **THEN** se ha guardado lo de las dos, y no se puede publicar hasta que quiten uno

### Requirement: Los documentos van con la definición

El fichero de la definición debe (MUST) llevar dentro el contenido de sus documentos. Al cargarlo se comprueba que están todos, y no se crea nada si falta alguno.

#### Scenario: Llevar un formulario a otra instalación

- **GIVEN** un formulario que da un modelo para descargar
- **WHEN** se descarga su definición y se importa en otra instalación
- **THEN** allí también se puede descargar el modelo

#### Scenario: Un documento que no está

- **GIVEN** una definición que nombra un documento y no lo lleva dentro
- **WHEN** alguien la importa
- **THEN** no se crea el formulario, y dice cuál falta

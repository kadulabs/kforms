# Cambios

## ADDED Requirements

### Requirement: Lo que rellena la unidad en la definición

Un formulario debe (MUST) poder llevar, aparte de sus páginas, las preguntas que rellena la unidad en cada envío. Pueden depender de lo que se responde, y lo que se responde no debe (MUST NOT) poder depender de ellas. No se debe (MUST NOT) poder publicar si no hay ninguna pregunta en ese apartado, o si pide un fichero o que se acepte un texto.

#### Scenario: Al revés

- **GIVEN** una pregunta de una página que aparece según lo que ponga la unidad
- **WHEN** se intenta publicar
- **THEN** no se puede, y dice qué pregunta hay que corregir

#### Scenario: Lo que recibe quien responde

- **GIVEN** un formulario publicado con preguntas para la unidad
- **WHEN** alguien lo abre para responder
- **THEN** su navegador no recibe esas preguntas, ni traducidas

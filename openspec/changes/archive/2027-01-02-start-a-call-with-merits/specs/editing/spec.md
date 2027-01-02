# Cambios

## ADDED Requirements

### Requirement: Una plantilla para una convocatoria

Entre las plantillas debe (MUST) haber una para una convocatoria de ayudas, con unos requisitos que no dejen seguir a quien no los cumple, unos méritos que se puntúen solos, con un máximo para cada clase, y los puntos que comprueba la unidad.

#### Scenario: Los puntos de los méritos

- **GIVEN** la convocatoria de la plantilla, en la que las publicaciones dan 40 puntos como mucho
- **WHEN** alguien pone seis libros, de 8 puntos cada uno
- **THEN** lee que por las publicaciones tiene 40

#### Scenario: Sin ningún mérito

- **WHEN** alguien no pone ninguna publicación
- **THEN** no tiene ningún punto por ellas

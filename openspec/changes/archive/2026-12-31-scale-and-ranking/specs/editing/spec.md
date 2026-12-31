# editing

## ADDED Requirements

### Requirement: Escribir las filas de una escala

Quien edita una escala debe (MUST) poder añadir, cambiar, mover y quitar sus filas y sus opciones, y pegar una lista en cualquiera de las dos. Al crearla, debe (MUST) tener ya las
opciones más habituales.

#### Scenario: La crea

- **WHEN** alguien añade una escala por filas
- **THEN** ya tiene cinco opciones, de «Muy en desacuerdo» a «Muy de acuerdo», y sólo le falta escribir las filas

#### Scenario: Ya hay siete opciones

- **WHEN** alguien quiere añadir otra
- **THEN** no puede, y lee que siete son las que caben

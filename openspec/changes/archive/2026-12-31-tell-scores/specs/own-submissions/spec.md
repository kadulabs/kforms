# Cambios

## ADDED Requirements

### Requirement: Leer la nota con un enlace

Quien respondió un cuestionario sin que se sepa quién es debe (MUST) poder leer su nota publicada, con los comentarios y lo que respondió, abriendo el enlace que recibe por correo, sin entrar con ninguna cuenta. El enlace sólo debe (MUST) abrir ese envío, y nada si la nota no está publicada. Debe (MUST) leer que quien tenga el enlace puede leerla.

#### Scenario: Un curso abierto

- **GIVEN** alguien que respondió sin cuenta y escribió su correo
- **WHEN** se publica su nota y abre el enlace que le llega
- **THEN** lee sus puntos y sus comentarios, sin que nadie le pida entrar

#### Scenario: La han ocultado

- **GIVEN** alguien que tiene el enlace de su nota
- **WHEN** quien la publicó la oculta y esa persona lo abre
- **THEN** lee que no se puede ver ahora, y no lee nada de lo que respondió

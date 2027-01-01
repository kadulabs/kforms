# Cambios

## ADDED Requirements

### Requirement: Leer y aceptar un texto

El texto que se acepta se debe (MUST) leer antes de su casilla. Si es largo puede (MAY) salir plegado, con un botón para leerlo entero. La casilla debe (MUST) empezar siempre vacía, también con un enlace que trae respuestas.

#### Scenario: Unas bases largas

- **GIVEN** un formulario con unas bases de una página
- **WHEN** alguien pulsa «Leer el texto entero»
- **THEN** las lee todas sin salir del formulario

#### Scenario: Un enlace que ya lo trae marcado

- **GIVEN** un enlace que da por aceptadas las bases
- **WHEN** alguien lo abre
- **THEN** la casilla está vacía

### Requirement: Aceptar lo que pone ahora

Si se publica otra versión del formulario, a quien lo tenía a medias se le debe (MUST) volver a pedir que acepte el texto cuando lo abre otra vez. Lo demás que había respondido debe (MUST) seguir.

#### Scenario: Cambian las bases

- **GIVEN** alguien que ha escrito su nombre y ha aceptado las bases, sin enviar
- **WHEN** se publican otras y vuelve a abrir el formulario
- **THEN** su nombre sigue escrito, lee las nuevas y la casilla está vacía

# Cambios

## ADDED Requirements

### Requirement: Buscar en una lista larga

En una lista que se despliega con más de doce opciones, o de la que se eligen varias, se debe (MUST) poder escribir y ver sólo las opciones con esas palabras en su nombre o en su descripción. No deben (MUST NOT) importar las mayúsculas, las tildes ni el orden. «Otro» y «Ninguna de las anteriores» deben (MUST) salir siempre.

#### Scenario: Encontrar una asignatura

- **GIVEN** una lista de ochenta asignaturas, con «Álgebra lineal»
- **WHEN** alguien escribe «lineal algebra»
- **THEN** ve esa asignatura, y la elige sin recorrer las demás

#### Scenario: No está la suya

- **GIVEN** una lista con la opción «Otra»
- **WHEN** alguien escribe algo que no está
- **THEN** lee que no hay ninguna con eso, y puede elegir «Otra»

#### Scenario: Se va sin elegir

- **GIVEN** alguien que ha escrito una parte de un nombre
- **WHEN** pasa a la pregunta siguiente
- **THEN** si sólo puede ser una opción queda elegida, y si pueden ser varias el campo queda como estaba

### Requirement: Lo elegido a la vista

Si se eligen varias opciones de una lista que se despliega, las elegidas deben (MUST) verse siempre debajo del campo, con un botón para quitar cada una. Después de quitar una, el foco debe (MUST) pasar a la siguiente o al campo.

#### Scenario: Quitar una de tres

- **GIVEN** alguien que ha elegido tres asignaturas
- **WHEN** pulsa el botón de quitar de la segunda
- **THEN** quedan la primera y la tercera, sin abrir la lista

### Requirement: Elegir de la lista con el teclado

Una lista en la que se busca se debe (MUST) poder usar sin ratón: las flechas pasan por las opciones, Intro elige sin enviar el formulario y Escape cierra sin cambiar nada. Un lector de pantalla debe (MUST) decir cuántas opciones se han encontrado.

#### Scenario: Elegir la segunda

- **GIVEN** alguien que ha escrito «quim» y ve tres asignaturas
- **WHEN** pulsa la flecha hacia abajo y después Intro
- **THEN** queda elegida la segunda, y el formulario no se envía

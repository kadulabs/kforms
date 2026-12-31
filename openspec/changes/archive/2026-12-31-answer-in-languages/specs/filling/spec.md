# filling

## ADDED Requirements

### Requirement: Leerlo en otro idioma

Un formulario que se ofrece en varios idiomas se debe (MUST) abrir en el último que eligió esa persona o, si no ha elegido, en el primero de los de su navegador que tenga el formulario. Se debe (MUST) poder cambiar en cualquier momento, con todos los idiomas a la vista y cada uno con su propio nombre, sin perder lo que se ha respondido.

#### Scenario: Con el navegador en inglés

- **GIVEN** un formulario en castellano, con sus textos en inglés
- **WHEN** lo abre alguien que tiene el navegador en inglés
- **THEN** lee en inglés las preguntas, los botones, los errores y las fechas

#### Scenario: Lo cambia a medias

- **GIVEN** alguien que ha respondido dos preguntas en inglés
- **WHEN** elige el catalán
- **THEN** lo lee todo en catalán, con esas dos respuestas donde estaban
- **AND** el próximo formulario que abra y que esté en catalán se abre así

#### Scenario: En ninguno de los suyos

- **WHEN** lo abre alguien que tiene el navegador en un idioma que el formulario no tiene
- **THEN** lo lee en el idioma en que se escribió

#### Scenario: Un enlace que dice el idioma

- **WHEN** alguien abre la dirección del formulario con `?lang=en`
- **THEN** lo lee en inglés

#### Scenario: Un formulario en un solo idioma

- **WHEN** alguien lo abre
- **THEN** no se le ofrece elegir

### Requirement: Lo que no está traducido

Un texto sin traducir se debe (MUST) ver en el idioma en que se escribió, y la página debe (MUST) avisar de que falta alguno. Un lector de pantalla debe (MUST) saber en qué idioma está cada texto.

#### Scenario: Falta una pregunta

- **GIVEN** un formulario con todo en inglés menos una pregunta
- **WHEN** alguien lo lee en inglés
- **THEN** esa pregunta sale en castellano, lee que parte del texto está sin traducir, y puede responder

#### Scenario: Un idioma en el que no están los botones

- **GIVEN** un formulario en castellano traducido al alemán
- **WHEN** alguien lo lee en alemán
- **THEN** las preguntas están en alemán, y los botones y los mensajes, en castellano

### Requirement: De derecha a izquierda

Un formulario que se lee en un idioma que se escribe de derecha a izquierda se debe (MUST) ver en ese sentido, también en un móvil.

#### Scenario: En árabe

- **WHEN** alguien elige el árabe
- **THEN** los textos empiezan a la derecha, las casillas están a la derecha de sus opciones, y no hay que desplazar la página de lado

### Requirement: Escribir un número en inglés

Quien lee un formulario en inglés debe (MUST) poder separar los miles con una coma y los decimales con un punto.

#### Scenario: Con miles y decimales, en inglés

- **GIVEN** alguien que lee en inglés una pregunta que admite dos decimales
- **WHEN** responde «1,234.5»
- **THEN** se guarda el número 1234,5

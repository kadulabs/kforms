# Cambios

## ADDED Requirements

### Requirement: Pedir que se acepte un texto

En el editor se debe (MUST) poder añadir una pregunta para aceptar un texto, y escribir el texto y lo que se lee junto a la casilla. Al crearla debe (MUST) ser obligatoria, y se debe (MUST) poder quitar.

#### Scenario: Añadir unas bases

- **WHEN** alguien añade «Aceptar un texto» y escribe las bases
- **THEN** en la página se leen encima de la casilla, que es obligatoria

### Requirement: Reconocer un texto que se acepta en un documento

Al empezar con un documento, un cuadro solo con su frase se debe (MUST) entender como una casilla para aceptar un texto. Si la frase dice que se acepta o que se ha leído, debe (MUST) ser obligatoria; si dice que se autoriza algo, no.

#### Scenario: Un cuadro al final del impreso

- **GIVEN** un impreso que acaba con «☐ He leído y acepto las normas»
- **WHEN** alguien lo elige para empezar
- **THEN** es una casilla obligatoria para aceptar un texto, y no una lista con una sola opción

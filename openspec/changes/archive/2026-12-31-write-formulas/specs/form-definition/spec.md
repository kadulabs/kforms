# form-definition

## ADDED Requirements

### Requirement: Fórmulas en la definición

Una parte de un texto que puede llevar formato debe (MUST) poder ser una fórmula, escrita en LaTeX. El texto de esa parte debe (MUST) ser cómo se lee, y es lo que sale donde no se puede dibujar.

#### Scenario: La tabla de respuestas

- **GIVEN** una opción que es la fórmula de «2 x más 1»
- **WHEN** alguien la elige
- **THEN** en la tabla de respuestas y en las descargas está «2 x más 1»

#### Scenario: Está mal escrita en un fichero

- **GIVEN** un fichero con una fórmula a la que le falta una llave
- **WHEN** alguien lo carga
- **THEN** se admite, y en el formulario se ve cómo se lee

# Cambios

## MODIFIED Requirements

### Requirement: Dirección corta

Quien creó un formulario debe (MUST) poder pedir una dirección corta, que lleve al formulario aunque después cambie la otra. No debe (MUST NOT) cambiar nunca, llevar signos que se confundan al leerlos, ni encontrarse probando otras.

#### Scenario: Se dicta en clase

- **GIVEN** un formulario con dirección corta
- **WHEN** alguien la escribe en su navegador
- **THEN** llega al formulario

#### Scenario: Se pide dos veces

- **GIVEN** un formulario que ya tiene dirección corta
- **WHEN** se vuelve a pedir en otra ventana
- **THEN** es la misma

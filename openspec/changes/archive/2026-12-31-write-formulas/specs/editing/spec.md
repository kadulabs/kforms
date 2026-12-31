# editing

## ADDED Requirements

### Requirement: Escribir una fórmula

Quien edita debe (MUST) poder poner una fórmula donde puede dar formato, con botones o en LaTeX, y ver cómo queda antes de ponerla. Una fórmula con algo mal no se debe (MUST NOT) poder poner. Una vez puesta, debe (MUST)
poder cambiarla o quitarla con el ratón y con el teclado.

#### Scenario: Con los botones

- **WHEN** quien edita pulsa el botón de la fracción, escribe el numerador y pulsa el tabulador
- **THEN** el hueco del denominador queda seleccionado, para escribir en él

#### Scenario: Un nombre que no existe

- **WHEN** quien edita escribe `\raiz{3}` y se para
- **THEN** lee que no existe y que pruebe con `\sqrt`, y ve la fórmula como estaba antes del error

#### Scenario: Queda un hueco

- **GIVEN** una raíz sin nada dentro
- **WHEN** quien edita intenta poner la fórmula
- **THEN** lee que falta rellenar el hueco, que queda seleccionado

#### Scenario: Cambiarla con el teclado

- **GIVEN** una pregunta con una fórmula en medio
- **WHEN** quien edita llega hasta ella con las flechas y pulsa **Intro**
- **THEN** se abre con lo que tenía, y al terminar sigue escribiendo detrás de ella

### Requirement: Cómo se lee una fórmula

Al escribir una fórmula se debe (MUST) proponer cómo se lee en voz alta, y quien edita debe (MUST) poder cambiarlo. Lo que ha escrito no se debe (MUST NOT) cambiar solo.

#### Scenario: La propuesta

- **WHEN** quien edita escribe `x^2 - 4x + 5 = 0`
- **THEN** se propone «x al cuadrado menos 4 x más 5 igual a 0»

#### Scenario: Cambia la fórmula después

- **GIVEN** una fórmula con la lectura escrita a mano
- **WHEN** quien edita cambia la fórmula
- **THEN** la lectura sigue como estaba, y se avisa de que la fórmula ha cambiado

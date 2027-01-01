# Cambios

## ADDED Requirements

### Requirement: Un bloque que avisa

Un bloque debe (MUST) poder ser un aviso, y un aviso debe (MUST) poder no dejar enviar. Lo que responda quien ve uno de estos no se debe (MUST NOT) admitir, tampoco si llega por la API. Un formulario en el que lo vería todo el mundo no se debe (MUST NOT) poder publicar.

#### Scenario: Llega por la API

- **GIVEN** un aviso que no deja enviar a quien no trabaja en la universidad
- **WHEN** alguien envía por la API que no trabaja en ella
- **THEN** no se admite ni se guarda

#### Scenario: Lo vería todo el mundo

- **WHEN** alguien quiere publicar un aviso que no deja enviar y que no depende de nada
- **THEN** no puede, y lee qué le falta

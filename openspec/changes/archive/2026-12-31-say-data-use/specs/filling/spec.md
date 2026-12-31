# Cambios

## ADDED Requirements

### Requirement: Para qué se piden los datos

Antes de responder se debe (MUST) leer para qué son los datos y cuánto tiempo se guardan, si el formulario lo dice. Al lado debe (MUST) haber un enlace a la página de protección de datos de la universidad, si la instalación tiene una. Se debe (MUST) leer también cuando para responder hay que entrar, y en la hoja en blanco.

#### Scenario: Antes de dar el correo

- **GIVEN** un formulario que dice para qué son sus datos, en una instalación con página de protección de datos
- **WHEN** alguien lo abre
- **THEN** lee para qué son y cuánto tiempo se guardan
- **AND** «Tus derechos sobre ellos» abre la página de la universidad en otra pestaña

#### Scenario: Hay que entrar para responder

- **GIVEN** un formulario así, que sólo se responde con la cuenta
- **WHEN** lo abre alguien que no ha entrado
- **THEN** lee para qué son los datos antes de entrar

#### Scenario: En la hoja

- **GIVEN** un formulario así
- **WHEN** quien lo gestiona lo imprime en blanco
- **THEN** en la hoja pone lo mismo, y la dirección de esa página escrita

#### Scenario: No lo dice

- **GIVEN** un formulario que no dice para qué son sus datos
- **WHEN** alguien lo abre
- **THEN** no hay ningún hueco, y la página de la universidad está sólo al pie

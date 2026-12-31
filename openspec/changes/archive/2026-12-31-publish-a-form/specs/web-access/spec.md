# web-access

## MODIFIED Requirements

### Requirement: Página de inicio de la universidad

La página de inicio debe (MUST) mostrar el nombre de la universidad, que sale de las opciones de la instalación, y la lista de los
formularios que reciben respuestas y que quien los creó ha querido que salgan, por orden alfabético y con el resumen de cada uno. Está en castellano.

#### Scenario: Alguien abre la instalación

- **GIVEN** una instalación con el nombre «Universidad de Ejemplo»
- **WHEN** alguien abre su dirección
- **THEN** la página y su título llevan «Universidad de Ejemplo»

#### Scenario: Hay formularios

- **WHEN** alguien pulsa un formulario de la lista
- **THEN** se abre ese formulario

#### Scenario: Todavía no hay ninguno

- **GIVEN** una instalación sin formularios que enseñar
- **WHEN** alguien abre su dirección
- **THEN** dice que todavía no hay ninguno

#### Scenario: El servidor no puede dar el nombre

- **WHEN** la página se carga, pero falla la petición del nombre
- **THEN** la página dice que no se ha podido cargar, y ofrece volver a intentarlo

#### Scenario: Falta el nombre

- **WHEN** el servidor arranca sin el nombre de la universidad
- **THEN** no arranca, y el mensaje nombra la opción que falta

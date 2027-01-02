# Cambios

## MODIFIED Requirements

### Requirement: Salir

Quien ha entrado debe (MUST) poder salir. Al salir se debe (MUST) cerrar también la sesión del servicio que comprueba las cuentas, y en esa pestaña no debe (MUST NOT) quedar nada de lo que leía ni de lo que había empezado a partir de un envío suyo.

#### Scenario: Un ordenador compartido

- **GIVEN** una persona que ha entrado y pulsa «Salir»
- **WHEN** alguien abre después «Mis formularios» en el mismo navegador
- **THEN** tiene que escribir un usuario y una contraseña

#### Scenario: Volver atrás después de salir

- **GIVEN** una persona que ha salido mientras leía las respuestas de un formulario
- **WHEN** alguien pulsa el botón de volver atrás del navegador
- **THEN** no ve esas respuestas

#### Scenario: Cambiar de cuenta

- **GIVEN** una persona que ha empezado otro envío con una copia de uno suyo
- **WHEN** pulsa «Cambiar de cuenta» y entra otra
- **THEN** la segunda ve el formulario en blanco
- **AND** si se había abierto con un enlace que trae respuestas, esas siguen puestas

## ADDED Requirements

### Requirement: Contraseñas que no se adivinan

Después de varias contraseñas equivocadas seguidas, una cuenta debe (MUST) dejar de admitir más durante un rato, también en la administración de las cuentas. En producción, una contraseña nueva de Kadu Forms debe (MUST) tener al menos doce letras, números o signos, y no ser el usuario ni el correo. Quien administra las cuentas debe (MUST) poder cambiar eso.

#### Scenario: Una contraseña corta

- **GIVEN** una instalación de producción
- **WHEN** alguien escribe una contraseña nueva de ocho letras
- **THEN** no vale, y se le dice cuántas hacen falta

#### Scenario: La universidad decide otra cosa

- **GIVEN** una instalación en la que se ha cambiado en Keycloak cómo tienen que ser las contraseñas
- **WHEN** se arranca otra vez o se pasa a una versión nueva
- **THEN** sigue siendo como lo dejó la universidad

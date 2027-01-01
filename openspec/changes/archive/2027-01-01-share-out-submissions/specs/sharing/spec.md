# Cambios

## ADDED Requirements

### Requirement: Ver sólo algunas respuestas

Quien tiene un formulario debe (MUST) poder hacer que una persona o un grupo vea sólo las respuestas que tienen alguna de unas opciones en una pregunta. Con ésas debe (MUST) poder hacer lo mismo que quien ve todas.

#### Scenario: Una facultad

- **GIVEN** un formulario que pregunta la facultad, con respuestas de varias
- **WHEN** quien lo tiene añade a una persona, elige «Ver sólo algunas» y marca «Derecho»
- **THEN** esa persona ve las de Derecho y las puede revisar, y encima de la tabla lee cuáles son las suyas

#### Scenario: Cambiar cuáles

- **GIVEN** una persona que ve sólo las de Derecho
- **WHEN** quien tiene el formulario le marca también «Ciencias»
- **THEN** ve desde ese momento las de las dos, también las que ya habían llegado

#### Scenario: Sin opciones

- **WHEN** el formulario no tiene ninguna pregunta en la que se elija entre opciones
- **THEN** «Ver sólo algunas» no está entre lo que se puede elegir

#### Scenario: Entra de dos maneras

- **GIVEN** una persona que ve las de Derecho, y que está en un grupo que ve las de Ciencias
- **WHEN** abre las respuestas
- **THEN** ve las de las dos facultades

### Requirement: Las respuestas que no le tocan

A quien ve sólo algunas respuestas, Kadu Forms no le debe (MUST NOT) enseñar las demás, ni decirle cuántas hay ni que existen. Lo debe (MUST) comprobar el servidor cada vez que se leen, con lo que ponen en ese momento.

#### Scenario: Con su número

- **GIVEN** una persona que ve sólo las de Derecho
- **WHEN** abre la dirección de una respuesta de Ciencias
- **THEN** lee que no existe, igual que con un número inventado

#### Scenario: El resumen y las descargas

- **WHEN** esa persona abre el resumen o descarga las respuestas
- **THEN** sólo están las de Derecho, y las cuentas son de ésas

#### Scenario: Un aviso

- **GIVEN** que ha pedido que se le avise por correo
- **WHEN** llega una respuesta de Ciencias
- **THEN** no recibe ningún correo

#### Scenario: La respuesta cambia

- **WHEN** quien respondió corrige una de Derecho y pone Ciencias
- **THEN** quien ve sólo las de Derecho deja de verla

# installation

## ADDED Requirements

### Requirement: Guardar una copia

Un comando debe (MUST) guardar en un solo fichero todo lo necesario para tener la misma instalación otra vez, sin pararla. Ese fichero sólo lo debe (MUST) poder leer
quien lo crea.

#### Scenario: Mientras se usa

- **GIVEN** una instalación que está recibiendo respuestas
- **WHEN** quien instala ejecuta `./kforms backup`
- **THEN** dice en qué fichero está la copia
- **AND** nadie nota nada

#### Scenario: Está parada

- **WHEN** quien instala hace la copia con la instalación parada
- **THEN** se hace igual, y la instalación sigue parada

#### Scenario: No se puede hacer

- **WHEN** no se puede terminar la copia
- **THEN** el comando falla, y no deja un fichero a medias que parezca bueno

### Requirement: Recuperar una copia

Un comando debe (MUST) dejar la instalación como estaba en una copia: opciones, versión, formularios, respuestas, cuentas y logotipo. Antes debe (MUST) preguntar, si
hay algo que se vaya a perder.

#### Scenario: En la misma máquina

- **GIVEN** una copia, y cambios hechos después
- **WHEN** quien instala la recupera y dice que sí
- **THEN** está lo que había en la copia, y no los cambios

#### Scenario: En otra máquina

- **GIVEN** un directorio donde sólo están el guion y una copia
- **WHEN** quien instala la recupera
- **THEN** funciona, con todo lo que había en la copia

#### Scenario: Un fichero roto

- **WHEN** el fichero no es una copia, o está incompleto
- **THEN** se dice, y lo que había sigue funcionando

#### Scenario: De otro tipo

- **WHEN** se intenta recuperar la copia de una de prueba sobre una de producción
- **THEN** se rechaza, y no cambia nada

### Requirement: Pasar a una versión nueva

Un comando debe (MUST) pasar la instalación a la versión del guion sin perder formularios ni respuestas. Antes debe (MUST) guardar una copia. Pasar a una versión
anterior se debe (MUST) rechazar.

#### Scenario: Una versión nueva

- **GIVEN** una instalación con respuestas
- **WHEN** quien instala pone el guion nuevo y ejecuta `./kforms upgrade`
- **THEN** funciona la versión nueva, con las mismas opciones, formularios, respuestas y cuentas
- **AND** hay una copia de justo antes

#### Scenario: La nueva no arranca

- **WHEN** la versión nueva no arranca
- **THEN** se dice con qué comando se vuelve a la anterior

#### Scenario: Ya está

- **WHEN** la instalación ya tiene la versión del guion
- **THEN** se dice, y no cambia nada

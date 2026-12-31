# own-submissions Specification

## Purpose

Volver a encontrar y a leer lo que cada persona ha enviado con su cuenta.

## Requirements

### Requirement: Ver lo que se ha enviado

Quien ha respondido con su cuenta debe (MUST) poder ver todos sus envíos, del último al primero, con el formulario, el número y la fecha, y abrir cada uno para leer
e imprimir lo que respondió.

#### Scenario: Otro día

- **GIVEN** alguien que respondió ayer dos formularios con su cuenta
- **WHEN** entra en **Mis envíos**
- **THEN** ve los dos, el último arriba, y puede leer lo que respondió en cada uno

#### Scenario: El formulario ha cambiado

- **GIVEN** un envío de una versión anterior de un formulario, que ahora está cerrado
- **WHEN** quien lo envió lo abre
- **THEN** lee las preguntas como estaban, con sus respuestas

#### Scenario: Todavía no hay ninguno

- **WHEN** alguien que no ha enviado nada entra en **Mis envíos**
- **THEN** lee qué habrá ahí

### Requirement: Un envío es de quien lo envía

Nadie más debe (MUST NOT) poder ver los envíos de una persona por este camino, ni saber si un número existe.

#### Scenario: El número de otra persona

- **WHEN** alguien abre la dirección del envío de otra persona
- **THEN** ve lo mismo que con un número que no existe

#### Scenario: Sin haber entrado

- **WHEN** alguien abre la dirección de su envío sin haber entrado
- **THEN** va a entrar, y después llega a ese envío

### Requirement: Lo anónimo no está

Una respuesta anónima no debe (MUST NOT) salir en **Mis envíos**, y la página debe (MUST) decirlo.

#### Scenario: Una encuesta anónima

- **GIVEN** alguien que ha respondido de forma anónima después de entrar
- **WHEN** abre **Mis envíos**
- **THEN** esa respuesta no está, y lee por qué

# Cambios

## MODIFIED Requirements

### Requirement: Con respuestas anónimas

En un formulario anónimo sólo se debe (MUST) decir cuántas personas han respondido, de tres en tres, y no quiénes. Nada de lo que se ve o se hace debe (MUST NOT) permitir deducirlo.

#### Scenario: Muy pocas personas

- **GIVEN** un formulario anónimo y cuatro personas invitadas
- **WHEN** quien las invitó mira las invitaciones
- **THEN** lee que no se dice cuántas han respondido, y por qué

#### Scenario: Llega una más

- **GIVEN** un formulario anónimo con veinte personas invitadas, de las que han respondido seis
- **WHEN** responde otra
- **THEN** quien las invitó sigue leyendo que han respondido seis o más

#### Scenario: Invita a alguien para saber si había respondido

- **GIVEN** una persona que ya ha respondido un formulario anónimo
- **WHEN** quien lo gestiona la invita, y después pulsa «Recordárselo»
- **THEN** lee lo mismo que si no hubiera respondido, y a esa persona no le llega el recordatorio

#### Scenario: Quita a alguien

- **GIVEN** un formulario anónimo con invitaciones
- **WHEN** quien invitó quita a una persona
- **THEN** su dirección desaparece de la lista
- **AND** los números de arriba no cambian

#### Scenario: Se lo recuerda a quien falte

- **WHEN** quien invitó envía el recordatorio de un formulario anónimo
- **THEN** le llega sólo a quien no ha respondido
- **AND** no se dice a cuántas personas ni a cuáles

## ADDED Requirements

### Requirement: Un máximo de correos al día

Cada persona no debe (MUST NOT) poder escribir en un día a más gente de la que dice la instalación, contando todos sus formularios y cada vez que lo pide. Eliminar un formulario, o quitar a alguien y volver a invitarlo, no debe (MUST NOT) devolver ninguno.

#### Scenario: Elimina el formulario

- **GIVEN** alguien que hoy ya ha invitado a todas las personas que puede
- **WHEN** elimina el formulario y crea otro
- **THEN** no puede invitar a nadie más hasta mañana

#### Scenario: Invita otra vez a la misma persona

- **WHEN** alguien quita a una persona y la vuelve a invitar
- **THEN** le llega otro correo, y cuenta como otro

# Quién responde

## ADDED Requirements

### Requirement: A quien se invita se le cumple lo que se le dijo

Quien responde con una invitación debe (MUST) leer antes de empezar qué sabrá quien le invitó. Un formulario anónimo al que se ha invitado a alguien no debe (MUST NOT) poder dejar de serlo.

#### Scenario: Le han invitado

- **WHEN** una persona abre el enlace de su invitación
- **THEN** lee que quien creó el formulario sabrá si ha respondido

#### Scenario: Le han invitado a uno anónimo

- **WHEN** una persona abre el enlace de su invitación a un formulario anónimo
- **THEN** lee que se sabrá cuántas personas han respondido, pero no si ella lo ha hecho

#### Scenario: Quiere saber quién es quién

- **GIVEN** un formulario anónimo con invitaciones
- **WHEN** quien lo creó intenta que deje de ser anónimo
- **THEN** no cambia nada, y lee por qué

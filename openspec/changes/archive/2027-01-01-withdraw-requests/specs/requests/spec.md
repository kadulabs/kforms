# Cambios

## MODIFIED Requirements

### Requirement: Un formulario que es una solicitud

Quien edita un formulario debe (MUST) poder decir que es una solicitud. Cada envío debe (MUST) estar entonces en un solo estado: recibida, en revisión, por corregir, aceptada, denegada o retirada. Los que ya habían llegado deben (MUST) estar recibidos. Un cuestionario no puede ser una solicitud.

#### Scenario: Pedir una sala

- **GIVEN** un formulario publicado que es una solicitud
- **WHEN** alguien lo envía
- **THEN** su envío está recibido, y es de los que faltan por revisar

#### Scenario: Ya es un cuestionario

- **GIVEN** un cuestionario en el editor
- **WHEN** alguien quiere convertirlo en solicitud
- **THEN** no puede, y lee que no puede ser las dos cosas

#### Scenario: Deja de ser una solicitud

- **GIVEN** una solicitud con envíos aceptados
- **WHEN** se publica sin ser una solicitud
- **THEN** los estados no se ven en ningún sitio, y vuelven si lo es otra vez

## ADDED Requirements

### Requirement: Una solicitud retirada

Una solicitud que ha retirado quien la envió no debe (MUST NOT) estar entre las que faltan por revisar. Quien ve las respuestas debe (MUST) leer cuándo se retiró y lo que se explica, y poder volver a revisarla. Nadie debe (MUST NOT) poder retirarla por quien la envió.

#### Scenario: La estaban revisando

- **GIVEN** alguien que tiene abierta una solicitud en revisión
- **WHEN** quien la envió la retira, y después pulsa «Aceptar»
- **THEN** no se acepta, y lee que está retirada

#### Scenario: Se arrepiente

- **GIVEN** una solicitud retirada
- **WHEN** quien la envió pide que la revisen, y quien la revisa pulsa «Volver a revisarla»
- **THEN** está en revisión, y es otra vez de las que faltan

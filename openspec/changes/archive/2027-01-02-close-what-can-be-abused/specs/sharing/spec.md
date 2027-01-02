# Cambios

## MODIFIED Requirements

### Requirement: Las respuestas que no le tocan

A quien ve sólo algunas respuestas, Kadu Forms no le debe (MUST NOT) enseñar las demás, ni decirle cuántas hay ni que existen. Lo debe (MUST) comprobar el servidor cada vez que se leen, con lo que ponen en ese momento.

#### Scenario: Con su número

- **GIVEN** una persona que ve sólo las de Derecho
- **WHEN** abre la dirección de una respuesta de Ciencias
- **THEN** lee que no existe, igual que con un número inventado

#### Scenario: El resumen y las descargas

- **WHEN** esa persona abre el resumen o descarga las respuestas
- **THEN** sólo están las de Derecho, y las cuentas son de ésas
- **AND** no lee cuántas plazas quedan en cada opción, que se cuentan con todas

#### Scenario: Un aviso

- **GIVEN** que ha pedido que se le avise por correo
- **WHEN** llega una respuesta de Ciencias
- **THEN** no recibe ningún correo

#### Scenario: La respuesta cambia

- **WHEN** quien respondió corrige una de Derecho y pone Ciencias
- **THEN** quien ve sólo las de Derecho deja de verla

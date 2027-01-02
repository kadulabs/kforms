# Cambios

## ADDED Requirements

### Requirement: Otras solicitudes de la misma persona

Al abrir una solicitud se debe (MUST) saber qué otras ha enviado a ese formulario la misma persona, por su cuenta o por su correo, y en qué está cada una. Quien sólo ve una parte no debe (MUST NOT) saber que hay otras fuera de ella.

#### Scenario: Ya había pedido otra

- **GIVEN** una persona a la que le denegaron una ayuda, y que ha pedido otra
- **WHEN** alguien abre la nueva
- **THEN** lee el número de la anterior y que está denegada, y la puede abrir

#### Scenario: La otra es de otro centro

- **GIVEN** una persona que sólo revisa las de Derecho
- **WHEN** abre una de alguien que también envió otra a Artes
- **THEN** no hay nada que diga que existe

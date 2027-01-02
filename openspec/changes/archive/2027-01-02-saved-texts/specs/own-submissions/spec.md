# Cambios

## ADDED Requirements

### Requirement: El enlace de una solicitud que se ha juntado

Quien abre el enlace de una solicitud que se ha juntado con otra debe (MUST) leer que ahora es una sola, y con qué número. Sólo debe (MUST) poder abrir la otra desde ahí si es de la misma persona.

#### Scenario: Son de la misma persona

- **GIVEN** dos solicitudes de la misma dirección que se han juntado
- **WHEN** abre el enlace de la que ya no está
- **THEN** lee el número de la otra, y la puede abrir

#### Scenario: Son de dos personas

- **GIVEN** dos solicitudes de direcciones distintas que se han juntado
- **WHEN** alguien abre el enlace de la que ya no está
- **THEN** lee el número de la otra, y no cómo abrirla

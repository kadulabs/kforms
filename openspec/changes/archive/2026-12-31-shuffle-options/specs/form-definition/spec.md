# form-definition

## ADDED Requirements

### Requirement: Opciones en orden aleatorio

La definición debe (MUST) poder decir que las opciones de una pregunta salen en orden aleatorio. «Otro», «Todas las anteriores» y «Ninguna de las anteriores» no se deben (MUST NOT) mover de su sitio.

#### Scenario: Con «Otro» al final

- **GIVEN** una pregunta con seis opciones y «Otro», en orden aleatorio
- **WHEN** se ordena para cualquier persona
- **THEN** «Otro» sigue siendo la última

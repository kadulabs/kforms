# filling

## ADDED Requirements

### Requirement: Escribir un número

En una pregunta de número se deben (MUST) poder separar los miles con un punto o con un espacio, y los decimales con una coma. Lo que no se sabe qué número es no se debe (MUST NOT) enviar como si lo
fuera.

#### Scenario: Con el punto de los miles

- **WHEN** alguien responde «1.500» a una pregunta sin decimales
- **THEN** se guarda el número 1500

#### Scenario: Con miles y decimales

- **GIVEN** una pregunta que admite dos decimales
- **WHEN** alguien responde «1.234,5»
- **THEN** se guarda el número 1234,5

#### Scenario: Con tres decimales

- **GIVEN** una pregunta que admite tres decimales
- **WHEN** alguien responde «1.125»
- **THEN** se guarda el número 1,125

#### Scenario: No se sabe qué número es

- **WHEN** alguien responde «1.23.456»
- **THEN** junto a la pregunta dice que escriba un número

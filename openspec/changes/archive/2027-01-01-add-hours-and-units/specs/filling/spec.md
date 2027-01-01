# Cambios

## ADDED Requirements

### Requirement: Responder con una cantidad de algo

Si un número es de algo, se debe (MUST) leer al lado del hueco, también con un lector de pantalla al llegar a él. Si quien responde lo escribe, se debe (MUST) aceptar igual.

#### Scenario: Con el símbolo del euro

- **GIVEN** una pregunta en euros que admite dos decimales
- **WHEN** alguien responde «1.200,5 €»
- **THEN** se guarda el número 1200,5

#### Scenario: De qué es el hueco, con un lector de pantalla

- **WHEN** alguien llega a ese hueco con un lector de pantalla
- **THEN** oye la pregunta y que es en euros

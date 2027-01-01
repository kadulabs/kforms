# Cambios

## ADDED Requirements

### Requirement: Oír lo que se calcula

Al leer en voz alta una pregunta que se calcula se debe (MUST) decir el resultado o, si todavía no lo hay, que sale de lo que se responda. Quien usa un lector de pantalla debe (MUST) oír el resultado cuando cambia.

#### Scenario: Escuchar el importe

- **GIVEN** un importe que ya se ha calculado
- **WHEN** alguien pide oír ese bloque
- **THEN** oye el nombre de la pregunta y el importe

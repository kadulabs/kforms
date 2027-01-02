# Cambios

## ADDED Requirements

### Requirement: Primero, quién lo pide

El servidor debe (MUST) saber si quien pide algo puede hacerlo antes de leer lo que envía.

#### Scenario: Sin haber entrado

- **WHEN** alguien que no ha entrado envía un fichero grande a una página de gestión
- **THEN** se rechaza sin guardarlo en la memoria

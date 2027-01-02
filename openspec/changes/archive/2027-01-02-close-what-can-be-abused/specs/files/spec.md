# Cambios

## MODIFIED Requirements

### Requirement: Nadie llena el disco

El servidor debe (MUST) limitar cuánto sube cada persona que ha entrado con su cuenta, y cuánto se sube desde cada red si no, en diez minutos y en un día. No debe (MUST NOT) guardar desde qué red se ha subido cada fichero.

#### Scenario: Alguien sube sin parar

- **GIVEN** una red que ha subido 3 GB en menos de diez minutos
- **WHEN** sube otro fichero
- **THEN** se rechaza, y se dice que se reintente en unos minutos

#### Scenario: Todo el día

- **GIVEN** una red desde la que hoy se han subido 20 GB
- **WHEN** se sube otro fichero
- **THEN** se rechaza

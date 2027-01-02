# Cambios

## ADDED Requirements

### Requirement: Lo que aparece no mueve a un lado lo demás

Al aparecer una pregunta, las que ya se veían no deben (MUST NOT) cambiar de sitio más que hacia abajo. Las que aparecen siempre a la vez, una detrás de otra, deben (MUST) poder ir en la misma línea si caben.

#### Scenario: El día y las horas

- **GIVEN** un formulario donde, al marcar «Sólo un día», aparecen el día y la hora, y detrás hay otra pregunta
- **WHEN** alguien lo marca en una pantalla ancha
- **THEN** el día y la hora salen en la misma línea, y la otra pregunta baja sin moverse a un lado

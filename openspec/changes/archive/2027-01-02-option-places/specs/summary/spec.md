# Cambios

## ADDED Requirements

### Requirement: Cuántas plazas quedan de cada opción

En el resumen, cada opción con las plazas limitadas debe (MUST) decir cuántas quedan y cuántas había.

#### Scenario: Un turno casi lleno

- **GIVEN** un turno de 20 plazas con 17 personas
- **WHEN** quien ve las respuestas abre el resumen
- **THEN** lee «Quedan 3 de 20» junto a ese turno

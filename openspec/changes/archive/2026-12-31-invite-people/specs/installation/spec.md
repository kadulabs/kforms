# Instalación

## ADDED Requirements

### Requirement: El máximo de invitaciones

Quien instala debe (MUST) poder decidir a cuántas personas puede invitar cada una en un día, entre todos sus formularios. Si no lo decide, son 2000.

#### Scenario: Se pasa

- **GIVEN** una instalación en la que se puede invitar a 100 personas al día
- **WHEN** alguien que ya ha invitado a 80 quiere invitar a otras 30
- **THEN** lee que hoy sólo puede enviar 20, y no se envía ninguna

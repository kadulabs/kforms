# Cambios

## ADDED Requirements

### Requirement: Nadie espera por ser el primero

La primera vez que se pide un formulario después de arrancar el servidor no debe (MUST NOT) tardar mucho más que las siguientes.

#### Scenario: Recién actualizado

- **GIVEN** un servidor que acaba de arrancar
- **WHEN** alguien abre un formulario de cualquier tamaño
- **THEN** el servidor lo manda en menos de 200 ms

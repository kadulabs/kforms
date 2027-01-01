# Cambios

## ADDED Requirements

### Requirement: Los idiomas de las páginas

Quien instala debe (MUST) poder elegir en qué idiomas están la página de inicio y «Mis envíos», entre los que hay, y en qué orden. El primero debe (MUST) ser el de quien no lee ninguno. Si no se dice, deben (MUST) estar todos.

#### Scenario: Primero, el gallego

- **GIVEN** una instalación con `LANGUAGES=gl,es`
- **WHEN** alguien con el navegador en alemán abre la página de inicio
- **THEN** la lee en gallego, y puede cambiar al castellano

#### Scenario: Un idioma que no hay

- **WHEN** alguien pone `LANGUAGES=es,fr`
- **THEN** no se cambia nada, y se dice cuáles se pueden poner

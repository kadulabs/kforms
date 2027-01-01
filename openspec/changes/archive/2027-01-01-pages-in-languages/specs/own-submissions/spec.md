# Cambios

## ADDED Requirements

### Requirement: Mis envíos en el idioma de cada persona

«Mis envíos» se debe (MUST) leer en el mismo idioma que la página de inicio, y se debe (MUST) poder cambiar allí. El título de cada formulario debe (MUST) estar en el idioma en que se respondió.

#### Scenario: La lista en inglés

- **GIVEN** alguien que ha respondido en inglés un formulario traducido
- **WHEN** abre «Mis envíos» con el navegador en inglés
- **THEN** los títulos de las columnas, las fechas y el nombre del formulario están en inglés

#### Scenario: También gestiona formularios

- **GIVEN** esa misma persona, que también crea formularios
- **WHEN** pasa de «Mis envíos» a «Mis formularios»
- **THEN** la página está en castellano

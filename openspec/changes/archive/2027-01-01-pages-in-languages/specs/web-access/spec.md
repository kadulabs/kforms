# Cambios

## ADDED Requirements

### Requirement: Página de inicio en el idioma de cada persona

La página de inicio y los avisos de error se deben (MUST) leer en el idioma que ha elegido cada persona o, si no ha elegido, en el primero de su navegador que ofrezca la instalación. Cada formulario de la lista debe (MUST) tener el título y el resumen en el idioma en que se abrirá.

#### Scenario: Con el navegador en inglés

- **GIVEN** un formulario traducido al inglés y otro que no lo está
- **WHEN** alguien con el navegador en inglés abre la página de inicio
- **THEN** la página y el título del primero están en inglés, y el del segundo, como se escribió

#### Scenario: Elegir otro idioma

- **WHEN** esa persona elige el euskera
- **THEN** la página pasa al euskera, y la próxima vez se abre en él

#### Scenario: Una dirección que no existe

- **GIVEN** alguien que ha elegido el catalán
- **WHEN** abre una dirección que no existe
- **THEN** lee en catalán que esa página no existe

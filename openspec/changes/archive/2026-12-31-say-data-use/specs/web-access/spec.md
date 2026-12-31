# Cambios

## ADDED Requirements

### Requirement: Las páginas de la universidad

Al pie de todas las páginas, también las de los formularios, debe (MUST) haber un enlace a cada una de las páginas que ha dicho la instalación: protección de datos, accesibilidad y aviso legal. Se deben (MUST) abrir en otra pestaña, para no perder lo que se está respondiendo.

#### Scenario: Desde un formulario a medias

- **GIVEN** una instalación con las tres páginas
- **WHEN** alguien que está respondiendo pulsa «Accesibilidad»
- **THEN** se abre en otra pestaña, y el formulario sigue como estaba

#### Scenario: Sólo una

- **GIVEN** una instalación que sólo ha dicho la de protección de datos
- **WHEN** alguien abre cualquier página
- **THEN** al pie está ese enlace, y ninguno más

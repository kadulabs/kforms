# Cambios

## ADDED Requirements

### Requirement: Decir las páginas de la universidad

Quien instala debe (MUST) poder decir la dirección de las páginas de protección de datos, accesibilidad y aviso legal. Las tres se pueden dejar en blanco. Lo que no es la dirección de una página web se debe (MUST) rechazar antes de cambiar nada.

#### Scenario: Una dirección que no lo es

- **GIVEN** una instalación en marcha
- **WHEN** quien la instaló pone `PRIVACY_URL=example.org/datos`, sin `https`
- **THEN** lee que esa opción está mal y cómo se escribe
- **AND** la instalación sigue como estaba

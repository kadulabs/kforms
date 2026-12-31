# Cambios

## ADDED Requirements

### Requirement: Qué hacer después de instalar

Al terminar de instalar se debe (MUST) decir lo siguiente que hace falta: en producción, dónde se añaden las cuentas, con qué usuario y en qué fichero está su contraseña; en una de prueba, con qué usuario y contraseña de ejemplo se entra. La contraseña de producción no se debe (MUST NOT) escribir en la pantalla.

#### Scenario: Una de producción, recién instalada

- **WHEN** termina de instalarse una de producción
- **THEN** dice la dirección en la que se añaden las cuentas, y que la contraseña está en `.env`
- **AND** la contraseña no sale

#### Scenario: Una de prueba, recién instalada

- **WHEN** termina de instalarse una de prueba
- **THEN** dice con qué usuario y contraseña se gestionan los formularios de ejemplo

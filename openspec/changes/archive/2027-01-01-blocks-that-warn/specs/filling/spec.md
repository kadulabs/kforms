# Cambios

## ADDED Requirements

### Requirement: Leer un aviso

Un aviso se debe (MUST) distinguir de los demás bloques sin depender del color, y al aparecer se debe (MUST) leer entero a quien usa un lector de pantalla. Quien ve uno que no deja enviar no debe (MUST NOT) poder pasar de página, y al intentarlo se le debe (MUST) llevar a él.

#### Scenario: Intenta seguir

- **GIVEN** alguien que ve «Así no se puede enviar» y no tiene nada más por corregir
- **WHEN** pulsa «Siguiente»
- **THEN** sigue en la misma página, con el foco en el aviso

#### Scenario: Cambia la respuesta

- **GIVEN** alguien a quien un aviso no le deja seguir
- **WHEN** cambia la respuesta de la que depende
- **THEN** el aviso desaparece y puede seguir

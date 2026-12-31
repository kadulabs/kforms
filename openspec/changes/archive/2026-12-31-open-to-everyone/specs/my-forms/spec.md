## ADDED Requirements

### Requirement: Los que están abiertos a toda la universidad

Un formulario al que puede entrar toda la universidad no debe (MUST NOT) salir en «Mis formularios» de quien no lo ha abierto nunca. Desde que lo abre, debe (MUST) salir, mientras siga abierto.

#### Scenario: La primera vez

- **GIVEN** un formulario abierto a toda la universidad
- **WHEN** alguien que no está en su lista abre su dirección
- **THEN** desde entonces lo tiene en «Mis formularios»

#### Scenario: Se cierra después

- **WHEN** quien lo creó elige que sólo entre quien está en la lista
- **THEN** ya no sale en «Mis formularios» de quien no está en ella

# my-forms

## ADDED Requirements

### Requirement: Cada persona ve sus páginas

A quien no puede crear formularios ni ver las respuestas de ninguno no se le debe (MUST NOT) ofrecer **Mis formularios** entre sus páginas.

#### Scenario: Alguien que sólo responde

- **GIVEN** alguien sin permiso para crear formularios, con quien no se ha compartido ninguno
- **WHEN** entra en **Mis envíos**
- **THEN** esa es la única página que se le ofrece

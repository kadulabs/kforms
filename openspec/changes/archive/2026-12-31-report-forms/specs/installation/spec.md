# Cambios

## ADDED Requirements

### Requirement: Quién administra los formularios

Quien instala debe (MUST) poder decir los correos de quienes revisan las denuncias, y a cuál se escribe con dudas. Sin los primeros no se debe (MUST NOT) ofrecer avisar. Sólo debe (MUST) administrar quien entra con uno de esos correos, comprobado por Keycloak.

#### Scenario: Una instalación nueva

- **GIVEN** una instalación de producción en la que no se ha dicho quién administra
- **WHEN** alguien abre un formulario
- **THEN** al pie no pone nada de avisar

#### Scenario: Un correo sin comprobar

- **GIVEN** una cuenta en la que alguien ha escrito el correo de quien administra, sin comprobarlo
- **WHEN** entra con ella
- **THEN** no ve las denuncias

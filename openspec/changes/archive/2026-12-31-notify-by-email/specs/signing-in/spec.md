# signing-in

## ADDED Requirements

### Requirement: Recuperar la contraseña

Si la instalación puede enviar correos, quien tiene una contraseña de Kadu Forms debe (MUST) poder cambiarla sin saber la anterior, con un enlace que llega a su
correo. La página no debe (MUST NOT) decir si una cuenta existe.

#### Scenario: La ha olvidado

- **GIVEN** una persona que entra con usuario y contraseña
- **WHEN** pide el enlace, lo abre y escribe una contraseña nueva
- **THEN** ha entrado, y la próxima vez vale la nueva

#### Scenario: Una cuenta que no existe

- **WHEN** alguien pide el enlace para un usuario inventado
- **THEN** ve lo mismo que si existiera

#### Scenario: Sin servidor de correo

- **WHEN** la instalación no puede enviar correos
- **THEN** la página de entrar no ofrece recuperar la contraseña

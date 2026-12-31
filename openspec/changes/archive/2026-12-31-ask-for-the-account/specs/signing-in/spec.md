# signing-in

## MODIFIED Requirements

### Requirement: Responder no necesita cuenta

Abrir, rellenar y enviar un formulario no debe (MUST NOT) pedir que se entre, salvo que quien lo creó lo haya decidido. Si el servicio que comprueba las cuentas
no funciona, los que no la piden se deben (MUST) poder seguir respondiendo, y los que sí, también por quien ya había entrado.

#### Scenario: Keycloak está parado

- **WHEN** alguien rellena y envía un formulario que no pide la cuenta
- **THEN** la respuesta llega, y se ve su número

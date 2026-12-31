# Cambios

## ADDED Requirements

### Requirement: Avisar de que ya está la nota

Quien publica las notas debe (MUST) poder elegir si se avisa por correo a cada persona. El correo no debe (MUST NOT) decir la nota ni nada de lo respondido. Con cuenta, debe (MUST) ir a la dirección comprobada de esa cuenta; sin ella, a la que se escribió en la primera pregunta que pide un correo. Si la nota se oculta antes de que salga, no se debe (MUST NOT) enviar.

#### Scenario: Una clase con cuenta

- **GIVEN** cuatro respuestas corregidas de personas que entraron con su cuenta
- **WHEN** quien edita publica las notas con «Decírselo por correo» marcado
- **THEN** cada una recibe un correo que lleva a su envío, y tiene que entrar para leerlo

#### Scenario: Se arrepiente enseguida

- **GIVEN** unas notas recién publicadas, con los correos todavía sin salir
- **WHEN** quien las publicó las oculta
- **THEN** esos correos no se envían

### Requirement: Saber quién no podrá leer su nota

Antes de publicar, quien lo hace debe (MUST) leer cuántas personas no van a poder leer su nota, porque respondieron sin cuenta y sin dejar su correo. Si quita el aviso por correo, debe (MUST) leer cuántas dependen de él para leerla.

#### Scenario: Falta un correo

- **GIVEN** dos respuestas sin cuenta, y sólo una con su correo
- **WHEN** quien edita pulsa «Publicar las notas»
- **THEN** lee que una no la podrá leer nadie

# installation

## ADDED Requirements

### Requirement: El servidor de correo

La instalación debe (MUST) poder enviar correos con el servidor de la universidad, con su dirección, su remitente y, si hacen falta, un usuario y una contraseña.
Sin él, todo lo demás debe (MUST) funcionar. Una contraseña no se debe (MUST NOT) enviar sin cifrar.

#### Scenario: Comprobar que funciona

- **WHEN** quien instala ejecuta `./kforms try-email` con una dirección
- **THEN** llega un correo de prueba o se dice por qué no

#### Scenario: Falta el remitente

- **WHEN** se da un servidor de correo sin decir desde qué dirección se envía
- **THEN** se rechaza, y no cambia nada

### Requirement: Los correos de una de prueba

Una instalación de prueba no debe (MUST NOT) enviar ningún correo fuera. Los que enviaría se deben (MUST) poder leer en ella.

#### Scenario: Un aviso

- **GIVEN** una instalación de prueba donde se avisa a una persona de ejemplo
- **WHEN** alguien envía una respuesta
- **THEN** el aviso se puede leer en `/mail`

#### Scenario: Los correos, en producción

- **WHEN** se abre `/mail` en una de producción
- **THEN** es una página que no existe

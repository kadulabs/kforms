# Cambios

## ADDED Requirements

### Requirement: El buzón de las solicitudes por correo

Con un servidor IMAP, una dirección y una contraseña, o una aplicación registrada en lugar de la contraseña, la instalación debe (MUST) leer las solicitudes que lleguen por correo. Sin cifrar la conexión no se debe (MUST NOT) enviar la contraseña. Un comando debe (MUST) decir si entra en el buzón o por qué no puede, sin cambiar nada en él.

#### Scenario: La contraseña está mal

- **GIVEN** una instalación con la contraseña del buzón mal escrita
- **WHEN** se ejecuta `./kaduforms try-inbox`
- **THEN** dice que el servidor no la acepta, y qué opciones hay que revisar

#### Scenario: Falta el servidor que envía

- **GIVEN** unas opciones con un buzón y sin servidor de correo
- **WHEN** se arranca con ellas
- **THEN** no cambia nada, y dice que hace falta para contestar a quien escribe

#### Scenario: El buzón deja de contestar

- **GIVEN** una instalación que lee un buzón
- **WHEN** su servidor no contesta durante una hora
- **THEN** todo lo demás funciona, y al volver llegan las solicitudes que estaban esperando

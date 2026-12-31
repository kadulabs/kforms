# Propuesta

## Why

Lo que se envía se guarda, pero no se sabe de quién es cada formulario ni quién puede ver sus respuestas. Para eso, quien los crea tiene que poder
entrar, y con la cuenta que ya tiene en su universidad.

Es la primera mitad de la versión 0.4, según el [orden de trabajo](../../../../docs/development/architecture.md#el-orden-de-trabajo).

## What Changes

- Se entra con usuario y contraseña, o con la cuenta de la universidad si se conecta (RF-CUM-01, RF-ADM-03, RF-ADM-04). Responder sigue sin necesitar
  cuenta.
- La página de entrar tiene el mismo aspecto que la aplicación, con el nombre de la universidad.
- Una página, «Mis formularios», con los que una persona ha creado o puede ver, y cuántas respuestas tienen (RF-POR-04).
- Una opción dice qué grupo puede crear formularios (RF-ADM-05). Todavía no se pueden crear: sólo se dice quién podrá.
- La instalación trae Keycloak, con su propia base de datos y sus contraseñas generadas. La de prueba tiene dos personas de ejemplo.

Está terminado cuando, en una instalación de prueba, una persona de ejemplo entra, ve los formularios de ejemplo como suyos, sale, y para volver a verlos
tiene que escribir otra vez la contraseña.

**Queda fuera:**

- Ver las respuestas y compartirlas: es la segunda mitad.
- Los correos de Keycloak, como el de contraseña olvidada: hacen falta las opciones del correo, en la 0.7.
- Que Keycloak avise cuando se cierra una cuenta. Mientras, una sesión dura doce horas como mucho.

**Descartado:**

- *Guardar las contraseñas en Kadu Forms* y conectarlo después con la universidad. Está en la decisión D9.
- *Que el navegador hable con Keycloak* y guarde los *tokens*. Cualquier fallo de la página los dejaría a la vista.

## Capabilities

### New Capabilities

- `signing-in`: entrar, salir, cuánto dura la sesión y quién puede crear formularios.
- `my-forms`: la página con los formularios de una persona.

### Modified Capabilities

- `installation`: Keycloak viene incluido, y la instalación de prueba tiene personas de ejemplo.

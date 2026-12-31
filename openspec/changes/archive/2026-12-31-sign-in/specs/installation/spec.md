# installation

## ADDED Requirements

### Requirement: Las cuentas vienen incluidas

La instalación debe (MUST) traer el servicio que comprueba las cuentas, en la misma dirección que Kadu Forms y con su propia base de datos. Sus contraseñas
se deben (MUST) generar al instalar. Lo que se cambie en él no se debe (MUST NOT) perder al parar, al arrancar ni al cambiar las opciones.

#### Scenario: Una cuenta que se ha creado

- **GIVEN** una instalación en la que se ha añadido una persona
- **WHEN** se para, se quita sin borrar los datos y se vuelve a arrancar
- **THEN** esa persona puede entrar

#### Scenario: Nadie de ejemplo en producción

- **WHEN** se instala una de producción
- **THEN** no hay ninguna persona de ejemplo

## MODIFIED Requirements

### Requirement: Una instalación de prueba tiene ejemplos

Una instalación de prueba debe (MUST) tener formularios de ejemplo, que se pueden rellenar nada más instalarla, y personas de ejemplo para entrar. Una de
producción no los debe (MUST NOT) tener.

#### Scenario: Recién instalada

- **WHEN** alguien instala una de prueba y abre su dirección
- **THEN** ve una lista con los formularios de ejemplo

#### Scenario: Entrar en una de prueba

- **WHEN** alguien entra como la persona de ejemplo que crea formularios
- **THEN** los formularios de ejemplo son suyos

#### Scenario: En producción

- **WHEN** alguien instala una de producción
- **THEN** no hay ningún formulario

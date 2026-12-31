# installation

## ADDED Requirements

### Requirement: El antivirus viene incluido

Una instalación de producción debe (MUST) traer el antivirus sin que haya que prepararlo, y se debe (MUST) poder quitar y volver a poner con una opción. Una de prueba no lo debe (MUST NOT) arrancar si no
se pide.

#### Scenario: Instala en producción

- **GIVEN** una máquina con 2 GB de memoria libre
- **WHEN** alguien instala en producción sin decir nada del antivirus
- **THEN** los ficheros que se adjuntan se miran

#### Scenario: No tiene memoria para él

- **GIVEN** una instalación con el antivirus
- **WHEN** quien la administra usa `./kforms start ANTIVIRUS=no`
- **THEN** el antivirus se para y deja libre su memoria
- **AND** lo demás sigue funcionando

### Requirement: El máximo de cada fichero

Quien administra la instalación debe (MUST) poder decir cuánto puede ocupar cada fichero, hasta 100 MB. Ningún formulario debe (MUST NOT) admitir más.

#### Scenario: Baja el máximo

- **GIVEN** un formulario que admite ficheros de 50 MB
- **WHEN** quien administra pone `LARGEST_FILE=10`
- **THEN** quien responde lee que el máximo son 10 MB, y uno mayor no se admite

### Requirement: Los ficheros, en la copia de seguridad

La copia de seguridad debe (MUST) llevar los ficheros adjuntos, y al recuperarla se deben (MUST) poder descargar.

#### Scenario: Recupera una copia con ficheros

- **GIVEN** una copia de una instalación con ficheros adjuntos
- **WHEN** alguien la recupera en otra máquina
- **THEN** cada respuesta tiene los suyos

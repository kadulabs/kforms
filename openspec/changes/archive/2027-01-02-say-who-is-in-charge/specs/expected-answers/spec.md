# Cambios

## ADDED Requirements

### Requirement: Decir quién se encarga

Quien ve todas las respuestas debe (MUST) poder apuntar el correo de quien se encarga de una o de varias de las que se esperan, hasta cinco personas en cada una, y deshacerlo. No hace falta que tengan cuenta, y no se les debe (MUST NOT) escribir por apuntarlas.

#### Scenario: Dos grupos de la misma persona

- **GIVEN** dos grupos que faltan
- **WHEN** quien gestiona los marca, pulsa «Poner responsable» y escribe un correo
- **THEN** ese correo se lee junto a los dos

#### Scenario: Un correo mal escrito

- **GIVEN** un grupo que falta
- **WHEN** quien gestiona escribe «ana@»
- **THEN** lee que no es un correo, y no se guarda

#### Scenario: Ya no se encarga nadie

- **GIVEN** un grupo con responsable
- **WHEN** quien gestiona deja el correo en blanco y guarda
- **THEN** el grupo se queda sin responsable

### Requirement: Pegar la lista de quién se encarga

Se debe (MUST) poder pegar una lista copiada de una hoja de cálculo, con las columnas en cualquier orden. Antes de guardar se debe (MUST) ver qué cambia, cuáles no tienen correo y qué líneas no se entienden, y por qué. Lo que no se entiende no debe (MUST NOT) impedir guardar lo demás.

#### Scenario: Una línea de un grupo que no existe

- **GIVEN** una lista de tres líneas, en la que una dice un grupo que no está en el formulario
- **WHEN** quien gestiona la pega
- **THEN** ve los dos cambios, y que esa línea no está en la lista
- **AND** al guardar se guardan los dos

#### Scenario: La hoja que se ha descargado

- **GIVEN** la hoja descargada de «Qué falta», con la columna «Responsable» rellena en algunas filas
- **WHEN** quien gestiona la pega entera
- **THEN** esas cambian, y las demás se quedan como están

#### Scenario: El mismo nombre en dos titulaciones

- **GIVEN** dos opciones que se llaman «Primer curso», una de Derecho y otra de Física
- **WHEN** se pega una línea con «Derecho», «Primer curso» y un correo
- **THEN** cambia la de Derecho

### Requirement: Las que no son de nadie

Cuando alguna tenga responsable, la página debe (MUST) decir cuántas de las que faltan no lo tienen, y cuáles son.

#### Scenario: Una sin responsable

- **GIVEN** tres grupos que faltan, dos de ellos con responsable
- **WHEN** quien gestiona pulsa «Sin responsable»
- **THEN** ve sólo el tercero

### Requirement: Quién lee los correos de quien se encarga

Los correos de quienes se encargan sólo los debe (MUST) leer quien ve todas las respuestas. No deben (MUST NOT) ir en la definición del formulario ni en sus copias.

#### Scenario: Quien responde

- **GIVEN** un formulario con responsables
- **WHEN** alguien lo abre para responder
- **THEN** en lo que recibe su navegador no hay ningún correo de ellos

# Cambios

## ADDED Requirements

### Requirement: Recordar lo que falta

Quien ve todas las respuestas debe (MUST) poder escribir por correo a quienes se encargan de lo que falta, o sólo de lo que elija. Cada persona debe (MUST) recibir un solo correo con todo lo suyo que falta. Antes de enviarlo se debe (MUST) ver a quién se escribe y cómo queda, y poder recibir una prueba.

#### Scenario: Una persona con dos grupos

- **GIVEN** dos grupos que faltan, con la misma persona responsable, y otro suyo que ya ha llegado
- **WHEN** quien gestiona pulsa «Recordar lo que falta» y lo envía
- **THEN** esa persona recibe un correo, que dice los dos que faltan

#### Scenario: Sólo de lo elegido

- **GIVEN** tres grupos que faltan, cada uno con su responsable
- **WHEN** quien gestiona marca uno, pulsa «Recordárselo» y lo envía
- **THEN** sólo recibe un correo quien se encarga de ese

#### Scenario: No se puede responder

- **GIVEN** un formulario cerrado al que le faltan respuestas
- **WHEN** quien gestiona abre «Qué falta»
- **THEN** no puede enviar recordatorios

### Requirement: El enlace de cada cosa que falta

En el correo, cada cosa que falta debe (MUST) llevar un enlace que abre el formulario con esa opción ya elegida, y con la respuesta de la que depende.

#### Scenario: Un grupo de Derecho

- **GIVEN** un formulario que pregunta la titulación y después el grupo
- **WHEN** quien se encarga de un grupo de Derecho pulsa su botón en el correo
- **THEN** el formulario se abre con Derecho y ese grupo elegidos

### Requirement: No recordar lo que ya ha llegado

Lo que falta se debe (MUST) mirar al enviar cada correo. Si todo lo de una persona ha llegado, no se le debe (MUST NOT) escribir.

#### Scenario: Llega mientras se envían

- **GIVEN** un recordatorio que todavía no ha salido
- **WHEN** llega la única respuesta que le faltaba a esa persona
- **THEN** no recibe ningún correo

### Requirement: Cuántos recordatorios recibe cada persona

Quien se encarga de algo no debe (MUST NOT) recibir más de un recordatorio al día del mismo formulario, lo envíe quien lo envíe. Debe (MUST) poder decir que no quiere más, sin entrar con su cuenta. Los recordatorios deben (MUST) contar en el máximo de personas a las que cada una puede escribir en un día.

#### Scenario: Dos veces el mismo día

- **GIVEN** una persona a la que se le ha recordado hace una hora
- **WHEN** quien gestiona quiere recordárselo otra vez
- **THEN** lee que ya se le ha recordado, y no se le envía

#### Scenario: No quiere más

- **GIVEN** un correo de estos
- **WHEN** quien lo recibe pulsa «No quiero más correos de este formulario» y lo confirma
- **THEN** no recibe más, y quien gestiona lo lee junto a su correo

#### Scenario: Más de los que se pueden

- **GIVEN** una instalación en la que cada persona puede escribir a 100 en un día
- **WHEN** alguien quiere recordárselo a 150
- **THEN** lee que no puede escribir a tantas, y no se envía a ninguna

### Requirement: Saber a quién se le ha recordado

Junto a cada responsable de algo que falta se debe (MUST) leer cuándo se le recordó por última vez, o por qué no se le pudo enviar.

#### Scenario: Un correo que no existe

- **GIVEN** una dirección que su servidor de correo no reconoce
- **WHEN** se le envía un recordatorio
- **THEN** quien gestiona lee que no se pudo enviar porque esa dirección no existe

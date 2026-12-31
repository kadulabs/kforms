## ADDED Requirements

### Requirement: Pasar un formulario

La persona de la que es un formulario debe (MUST) poder pasárselo a otra por su correo, eligiendo si después lo edita, sólo ve las respuestas o lo deja. No cambia nada hasta que la otra lo acepta, y debe
(MUST) tener catorce días. Al aceptarlo pasa a poder todo lo que podía quien lo creó, y no deben (MUST NOT) cambiar la dirección, las respuestas ni quién más entra.

#### Scenario: Lo acepta

- **GIVEN** un formulario de Inés, que elige seguir editándolo y se lo quiere pasar a Marcos
- **WHEN** Marcos lo acepta
- **THEN** es de Marcos, que puede eliminarlo y decidir quién entra
- **AND** Inés lo edita, y su dirección sigue siendo la misma

#### Scenario: Antes de contestar

- **WHEN** Marcos abre lo que le ha llegado
- **THEN** ve cuántas respuestas tiene, quién puede entrar, qué contacto se lee, hasta cuándo puede contestar y qué le tocará hacer

#### Scenario: Dice que no

- **WHEN** Marcos dice que no
- **THEN** sigue siendo de Inés, que lo lee en «Personas»

#### Scenario: No contesta

- **GIVEN** una petición de hace quince días
- **WHEN** Marcos la abre
- **THEN** lee que ya no se puede aceptar
- **AND** sigue siendo de Inés, que puede pedírselo a otra persona

#### Scenario: Quien lo pidió cambia de idea

- **WHEN** Inés cancela la petición
- **THEN** Marcos ya no lo puede aceptar

#### Scenario: Quien edita no lo puede pasar

- **GIVEN** una persona que puede editar un formulario que no es suyo
- **WHEN** abre «Personas»
- **THEN** no puede pasarlo a nadie

### Requirement: Un formulario de un grupo

Un formulario se debe (MUST) poder pasar a un grupo de la universidad. Lo acepta cualquiera que esté en él, y nadie puede decir que no por los demás. Desde entonces cualquiera del grupo debe (MUST) poder
hacerlo todo. Si quien lo pasa ya está en el grupo, no hace falta que lo acepte nadie, pero se le debe (MUST) preguntar antes.

#### Scenario: Lo acepta una persona del grupo

- **GIVEN** un formulario que se quiere pasar a «Servicio de Audiovisuales»
- **WHEN** lo acepta alguien de ese grupo
- **THEN** cualquiera del grupo puede eliminarlo, y en «Mis formularios» pone que es de su grupo

#### Scenario: Al grupo propio

- **GIVEN** una persona a la que se avisa por correo de las respuestas
- **WHEN** pasa el formulario a un grupo en el que está, y lo confirma
- **THEN** ya es del grupo, y le siguen llegando los avisos

#### Scenario: Un grupo que no se conoce

- **WHEN** se escribe el nombre de un grupo del que no ha entrado nadie
- **THEN** no se pide nada, y se explica junto al campo

### Requirement: Avisar al pasar un formulario

Si la instalación envía correos, a la persona a la que se le quiere pasar un formulario le debe (MUST) llegar uno con el enlace para contestar. A quien lo pidió le debe (MUST) llegar uno cuando se acepta, se rechaza o termina el
plazo. A un grupo no se le debe (MUST NOT) escribir.

#### Scenario: Se acepta

- **WHEN** Marcos acepta el formulario de Inés
- **THEN** a Inés le llega un correo que dice de quién es ahora y qué puede hacer ella

#### Scenario: Se cancela antes de que salga

- **WHEN** Inés cancela la petición antes de que salga el correo
- **THEN** a Marcos no le llega nada

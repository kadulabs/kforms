# Cambios

## ADDED Requirements

### Requirement: Añadir a una persona a mano

Quien puede cambiar el formulario debe (MUST) poder añadir a una persona sin ninguna hoja, con su correo y las preguntas del formulario. No se guarda si falta algo obligatorio o algo no vale, ni si esa persona ya tiene una igual. Lo que sólo puede poner la propia persona se queda en blanco.

#### Scenario: Faltaba una

- **GIVEN** un curso cuyos certificados ya se han repartido
- **WHEN** alguien añade a mano a quien faltaba
- **THEN** esa persona recibe el aviso y lee el suyo

#### Scenario: Dos veces la misma

- **GIVEN** una persona que ya tiene una
- **WHEN** se escribe otra con los mismos datos
- **THEN** no se guarda, y pone que ya tiene una igual

### Requirement: Cambiar lo de una persona

Quien puede cambiar el formulario debe (MUST) poder cambiar a mano lo que ha añadido. Si otra persona lo ha cambiado mientras tanto no se guarda, y se dice. Lo que envió una persona por su cuenta no se debe (MUST NOT) cambiar así.

#### Scenario: Una errata

- **GIVEN** un certificado con el nombre mal escrito
- **WHEN** se corrige
- **THEN** quien lo recibió lee el nombre bueno, y no se le avisa otra vez

#### Scenario: Dos a la vez

- **GIVEN** dos personas que están cambiando el mismo
- **WHEN** la segunda guarda
- **THEN** lee que alguien lo ha cambiado, y lo que ha escrito sigue ahí

### Requirement: Corregir el correo

El correo de una que se ha añadido se debe (MUST) poder cambiar mientras nadie haya entrado con él, y avisar a la dirección nueva. El enlace que se hubiera enviado a la anterior no debe (MUST NOT) abrir nada desde entonces.

#### Scenario: Estaba mal escrito

- **GIVEN** un aviso que no ha llegado porque esa dirección no existe
- **WHEN** se pone la buena y se guarda
- **THEN** sale otro aviso, con otro enlace

#### Scenario: Ya es de alguien

- **GIVEN** una persona que ya ha entrado y tiene la suya
- **WHEN** alguien la va a cambiar
- **THEN** ve su correo, pero no lo puede cambiar

# respondents

## ADDED Requirements

### Requirement: Sólo algunas personas y grupos

Quien creó un formulario debe (MUST) poder limitarlo a las personas y los grupos que diga. Sólo lo debe (MUST) poder responder quien entre con su cuenta y esté en
la lista, por su correo o por uno de sus grupos. Añadir y quitar debe (MUST) valer desde ese momento.

#### Scenario: Está en un grupo de la lista

- **GIVEN** un formulario limitado al profesorado de Química
- **WHEN** entra alguien de ese grupo
- **THEN** puede responderlo

#### Scenario: No está en la lista

- **GIVEN** un formulario limitado a tres personas
- **WHEN** entra otra
- **THEN** ve su título y para quién es, y que no puede responderlo, y ninguna pregunta
- **AND** ve con qué cuenta ha entrado, y puede entrar con otra

#### Scenario: Se quita a alguien que lo estaba rellenando

- **GIVEN** alguien que está rellenando un formulario limitado
- **WHEN** quien lo creó la quita de la lista, y después esa persona pulsa «Enviar»
- **THEN** no se guarda nada, y se le dice por qué

#### Scenario: Un correo sin comprobar

- **GIVEN** un formulario limitado a un correo
- **WHEN** entra alguien que ha escrito ese correo en su cuenta, sin que nadie lo haya comprobado
- **THEN** no puede responderlo

### Requirement: Escribir la lista

Se debe (MUST) poder añadir muchos correos a la vez, copiados de otro programa, y también a quien no haya entrado nunca. Si algo de lo que se pega no es un correo,
no se debe (MUST NOT) añadir una parte sin decirlo.

#### Scenario: Una lista copiada de un correo

- **WHEN** quien creó el formulario pega `Ana García <ana@example.org>; luis@example.org`
- **THEN** quedan en la lista las dos personas

#### Scenario: Uno está mal escrito

- **WHEN** pega cuatro líneas, y una de ellas no es un correo
- **THEN** no se añade ninguna, se le dice cuál es, y lo que había pegado sigue en su sitio

#### Scenario: Un grupo en el que no ha entrado nadie

- **WHEN** escribe el nombre de un grupo que no se conoce
- **THEN** queda en la lista, y la lista dice que no ha entrado nadie de ese grupo

# Cambios

## ADDED Requirements

### Requirement: Corregir un dato de una solicitud

Quien revisa una solicitud debe (MUST) poder cambiar lo que se respondió, salvo los ficheros y los textos aceptados. Debe (MUST) decir por qué, y ver antes qué ponía y qué va a poner. Lo nuevo debe (MUST) cumplir lo que pide el formulario; lo que ya estaba mal se puede quedar como estaba. No se debe (MUST NOT) poder mientras está por corregir ni si se ha retirado.

#### Scenario: Una errata

- **GIVEN** una solicitud en la que pone 12 noches, y eran 2
- **WHEN** alguien lo cambia y escribe por qué
- **THEN** pone 2, lo que se calcula con ello también cambia, y la solicitud sigue en el mismo estado

#### Scenario: La errata está en el correo

- **GIVEN** una solicitud enviada sin cuenta, con un correo mal escrito
- **WHEN** alguien lo corrige y deja marcado «Avisar por correo»
- **THEN** el aviso llega a la dirección corregida, y no dice qué ha cambiado

#### Scenario: Otra persona la ha cambiado mientras tanto

- **GIVEN** dos personas que corrigen la misma solicitud
- **WHEN** la segunda guarda lo suyo sin haber visto lo de la primera
- **THEN** no se guarda, se le dice, y lo que había escrito sigue ahí

#### Scenario: Deja de ser de las que puede ver

- **GIVEN** alguien que sólo ve las solicitudes de Derecho
- **WHEN** corrige la facultad de una, y pone Medicina
- **THEN** se guarda, y vuelve a la tabla, donde se le dice que ya no la puede ver

### Requirement: Volver a poner lo que había

De cada corrección debe (MUST) quedar quién la hizo, cuándo, por qué, qué ponía antes y qué pone después. Desde ahí se debe (MUST) poder volver a poner lo de antes, también cuando corrigió quien la envió. Eso es otra corrección, con su motivo.

#### Scenario: No era una errata

- **GIVEN** una solicitud en la que se han cambiado 12 noches por 2
- **WHEN** alguien pulsa «Volver a poner lo de antes» y lo confirma
- **THEN** pone 12 otra vez, y quedan apuntadas las dos correcciones

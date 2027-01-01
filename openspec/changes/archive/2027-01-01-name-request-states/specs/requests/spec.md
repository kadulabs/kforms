# Cambios

## ADDED Requirements

### Requirement: Estados con el nombre que les pone el formulario

Quien edita una solicitud debe (MUST) poder poner otro nombre a «En revisión», «Aceptada» y «Denegada», tener varios estados en el lugar de cada uno y decir qué significan. Con cada uno debe (MUST) pasar lo mismo que con el de siempre del que sale. «Recibida», «Por corregir» y «Retirada» no cambian.

#### Scenario: Se concede una parte

- **GIVEN** una solicitud en la que se acepta de dos maneras, «Concedida» y «Concedida en parte»
- **WHEN** alguien pulsa «Aceptar» y elige la segunda
- **THEN** está concedida en parte, deja de faltar por revisar, y se puede ver sólo las que están así

#### Scenario: Espera un informe

- **GIVEN** dos estados en el lugar de «En revisión», «Pendiente de informe» y «En la comisión»
- **WHEN** alguien pasa una solicitud del primero al segundo
- **THEN** sigue faltando por revisar, y queda apuntado quién lo hizo y cuándo

#### Scenario: Otra manera de denegar

- **GIVEN** un estado «Fuera de plazo» en el lugar de «Denegada»
- **WHEN** alguien pone una solicitud en él sin decir por qué
- **THEN** no se hace nada, y lee que tiene que decir por qué

### Requirement: Cambiar los estados de un formulario publicado

Si cambia el nombre de un estado, las solicitudes que ya estaban en él deben (MUST) llamarse como ahora. Si se quita, las que están en él deben (MUST) conservarlo con el nombre que tenía, se deben (MUST) poder ver aparte y se deben (MUST) poder pasar a los que hay ahora.

#### Scenario: «Aceptada» pasa a ser «Concedida»

- **GIVEN** una solicitud aceptada
- **WHEN** se publica el formulario con ese estado llamado «Concedida»
- **THEN** la que ya estaba aceptada pone «Concedida»

#### Scenario: Se quita un estado que se usa

- **GIVEN** una solicitud «En la comisión»
- **WHEN** se publica el formulario sin ese estado
- **THEN** sigue poniendo «En la comisión», y se puede aceptar o denegar
- **AND** ninguna otra se puede poner en él

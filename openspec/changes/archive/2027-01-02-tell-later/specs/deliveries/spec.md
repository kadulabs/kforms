# Cambios

## ADDED Requirements

### Requirement: Avisar más tarde

Quien puede cambiar el formulario debe (MUST) poder avisar después a quienes no se avisó, a todas a la vez o a una sola, y volver a avisar a una con el mismo enlace. Cuentan en el máximo del día. Mientras un aviso está saliendo no se debe (MUST NOT) enviar otro a esa persona.

#### Scenario: Repasarlo antes

- **GIVEN** una hoja que se guardó sin avisar
- **WHEN** al día siguiente se envían los avisos
- **THEN** cada persona recibe el suyo, y el botón desaparece

#### Scenario: Dice que no le ha llegado

- **GIVEN** una persona a la que ya se avisó
- **WHEN** se le avisa otra vez
- **THEN** recibe otro correo con el mismo enlace

### Requirement: Los avisos que no se pudieron enviar

Quien puede cambiar el formulario debe (MUST) poder intentarlo otra vez con todos los que fallaron, o descartarlos para que no salgan más.

#### Scenario: El buzón estaba lleno

- **GIVEN** un aviso que no se pudo enviar porque el buzón estaba lleno
- **WHEN** se vuelve a intentar y ya hay sitio
- **THEN** la persona lo recibe, y deja de salir encima de la tabla

#### Scenario: Ya se lo ha dicho alguien

- **GIVEN** una persona a la que no se pudo avisar y a la que se ha llamado por teléfono
- **WHEN** se descarta
- **THEN** ya no sale entre las que no se ha podido avisar

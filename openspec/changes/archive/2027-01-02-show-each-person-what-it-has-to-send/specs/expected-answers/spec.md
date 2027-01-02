# Cambios

## ADDED Requirements

### Requirement: Lo que le falta a cada persona

Quien entra con su cuenta debe (MUST) ver en «Mis envíos» lo que falta por llegar de lo que se encarga, con un enlace que abre el formulario con esa opción ya elegida, y hasta cuándo se puede enviar. Las demás páginas de quien ha entrado deben (MUST) decir cuántas cosas son. Sólo debe (MUST) salir lo que se puede enviar en ese momento.

#### Scenario: Se encarga de dos grupos

- **GIVEN** una persona que se encarga de dos grupos que faltan
- **WHEN** entra con su cuenta
- **THEN** la cabecera dice que le faltan dos, y en «Mis envíos» los lee
- **AND** al enviar uno, queda uno

#### Scenario: Lo ha enviado otra persona

- **GIVEN** un grupo con dos responsables
- **WHEN** uno de los dos lo envía
- **THEN** al otro ya no le falta

#### Scenario: El formulario se cierra

- **GIVEN** una persona a la que le falta algo de un formulario que se acaba de cerrar
- **WHEN** abre «Mis envíos»
- **THEN** no lee que le falte nada

#### Scenario: Un correo sin comprobar

- **GIVEN** una cuenta con un correo que no se ha comprobado, igual que el de un responsable
- **WHEN** entra
- **THEN** no lee nada de lo que le falta a esa persona

## ADDED Requirements

### Requirement: Los que otra persona quiere pasar

«Mis formularios» debe (MUST) decir qué formularios le quieren pasar a quien la abre, o a un grupo en el que está, quién y hasta cuándo, con cómo verlos. Debe (MUST) decirlo también si no tiene ninguno.

#### Scenario: Le quieren pasar uno

- **GIVEN** una persona sin formularios a la que le quieren pasar uno
- **WHEN** entra en Kadu Forms
- **THEN** llega a «Mis formularios», donde lee quién se lo quiere pasar y hasta cuándo puede contestar

#### Scenario: Ya ha contestado

- **WHEN** lo acepta o dice que no
- **THEN** el aviso ya no sale

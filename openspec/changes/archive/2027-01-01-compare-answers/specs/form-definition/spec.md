# Cambios

## ADDED Requirements

### Requirement: Un límite que es otra respuesta

El mínimo y el máximo de una fecha, una hora o un número deben (MUST) poder ser lo respondido en una pregunta anterior del mismo tipo. En una fecha se debe (MUST) poder decir cuántos días antes o después, y en una hora, cuántos minutos. Si esa pregunta no tiene respuesta, no debe (MUST NOT) haber límite.

#### Scenario: Volver antes de salir

- **GIVEN** un día de vuelta que no puede ser antes que el de ida
- **WHEN** alguien envía una vuelta del 9 de marzo con una ida del 10
- **THEN** no se admite, y el límite que se dice es el 10 de marzo

#### Scenario: La otra está en blanco

- **GIVEN** ese mismo formulario
- **WHEN** alguien responde la vuelta y deja en blanco la ida
- **THEN** la vuelta se admite

#### Scenario: Se compara con algo que va después

- **GIVEN** un límite que depende de una pregunta que va después, que ya no está o que es de otro tipo
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y se dice qué límite es

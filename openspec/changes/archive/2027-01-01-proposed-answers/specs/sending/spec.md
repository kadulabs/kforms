# Cambios

## MODIFIED Requirements

### Requirement: El servidor repite el cálculo

Al recibir una respuesta, también cuando se cambia una ya enviada, el servidor debe (MUST) calcular de nuevo cada resultado y guardar el suyo. El que llega no se debe (MUST NOT) tener en cuenta, salvo que sea sólo una propuesta. Si depende del día, debe (MUST) ser el día en que se envió por primera vez.

#### Scenario: Alguien envía otro importe

- **GIVEN** un importe que con 3 noches es 181,5
- **WHEN** llega por la API una respuesta con 3 noches y un importe de 1
- **THEN** se guarda 181,5

#### Scenario: Se cambia diez días después

- **GIVEN** una fecha que se calcula como 30 días después del día en que se responde
- **WHEN** alguien cambia su respuesta diez días después de enviarla
- **THEN** esa fecha sigue siendo la misma

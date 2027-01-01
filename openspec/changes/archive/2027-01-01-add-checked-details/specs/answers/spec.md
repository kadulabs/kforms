# Cambios

## ADDED Requirements

### Requirement: Datos que se comprueban solos

Hay preguntas de teléfono, de página web, de documento de identidad, de código postal y de cuenta bancaria. Se debe (MUST) comprobar que lo respondido sea posible, y no sólo su forma: la letra del documento y los dígitos de control del IBAN. Se deben (MUST) admitir con espacios, puntos, guiones y minúsculas, y guardar siempre igual.

#### Scenario: Cada cual lo escribe a su manera

- **WHEN** se responde `12.345.678-z` a una pregunta de documento de identidad
- **THEN** se guarda `12345678Z`

#### Scenario: Una letra que no corresponde

- **WHEN** se responde `12345678A` a esa pregunta
- **THEN** no se acepta, y se dice que esa letra no es la de ese número

#### Scenario: Una cifra cambiada en una cuenta

- **WHEN** se responde `ES91 2100 0418 4502 0005 1333` a una pregunta de cuenta bancaria
- **THEN** no se acepta, y se dice que ese IBAN no es correcto

#### Scenario: Un teléfono de otro país

- **WHEN** se responde `00351 912 345 678` a una pregunta de teléfono
- **THEN** se guarda `+351912345678`

#### Scenario: Leerlo y descargarlo

- **GIVEN** una respuesta con el teléfono `600123456`
- **WHEN** alguien la lee, y después la descarga
- **THEN** la lee en grupos, `600 123 456`, y en la hoja va sin espacios

#### Scenario: Un pasaporte

- **GIVEN** una pregunta de documento de identidad que admite un pasaporte
- **WHEN** se responde `XDA123456`
- **THEN** se acepta

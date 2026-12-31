# submissions

## ADDED Requirements

### Requirement: Quién ha enviado cada respuesta

Si una respuesta tiene quién la ha enviado, su nombre y su correo se deben (MUST) ver en la tabla, al abrirla y en lo que se descarga, y se debe (MUST) poder
buscar y ordenar por ellos. Si ninguna lo tiene, no se debe (MUST NOT) enseñar ese hueco.

#### Scenario: Buscar a una persona

- **GIVEN** un formulario que pide la cuenta, con veinte respuestas
- **WHEN** quien lo creó busca el nombre de una persona
- **THEN** queda la respuesta que envió, aunque su nombre no esté en ninguna pregunta

#### Scenario: Un formulario abierto a cualquiera

- **WHEN** alguien ve las respuestas de un formulario que no pide la cuenta
- **THEN** la tabla no tiene columnas de nombre ni de correo

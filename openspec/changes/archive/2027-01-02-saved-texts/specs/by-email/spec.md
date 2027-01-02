# Cambios

## ADDED Requirements

### Requirement: Juntar dos solicitudes que son la misma

Una solicitud que es un correo y nada más se debe (MUST) poder juntar con otra del mismo formulario. Lo que decía, sus ficheros, sus mensajes y sus notas deben (MUST) quedar en la otra, y ella deja de existir. Si ya se ha resuelto, corregido o rellenado, o si llegó por el formulario, no se debe (MUST NOT) poder. Se debe (MUST) avisar antes de que no se puede deshacer.

#### Scenario: Escribió otra vez

- **GIVEN** una persona que escribió dos correos por lo mismo
- **WHEN** quien la revisa junta el segundo con la primera solicitud
- **THEN** está entre los mensajes de la primera, con lo que traía, y espera una contestación

#### Scenario: Se acaba de resolver

- **GIVEN** una ventana abierta para juntar una solicitud
- **WHEN** otra persona la acepta antes de que se confirme
- **THEN** no se junta, y se lee que ya se ha hecho algo con ella

#### Scenario: Buscan el número que ya no está

- **GIVEN** una solicitud que se juntó con otra
- **WHEN** alguien busca su número, o contestan a uno de sus correos
- **THEN** sale la otra, y a ella llega la contestación

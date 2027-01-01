# Cambios

## ADDED Requirements

### Requirement: Descargar lo propio

Quien ha enviado algo con su cuenta debe (MUST) poder descargar todos sus envíos juntos, con lo mismo que lee en la página de cada uno: en una hoja de cálculo, en datos para programas y, si adjuntó ficheros, también esos ficheros. No debe (MUST NOT) llevar nada de otra persona ni lo que la unidad se guarda para sí.

#### Scenario: Los viajes del año

- **GIVEN** alguien que ha enviado seis hojas de gastos y una reserva
- **WHEN** descarga la hoja de cálculo
- **THEN** tiene la lista de los siete envíos, una hoja por cada formulario y otra con las filas de los gastos, que se pueden sumar

#### Scenario: Las preguntas eran otras

- **GIVEN** dos envíos del mismo formulario, que cambió entre uno y otro
- **WHEN** quien los envió los descarga
- **THEN** están en la misma hoja, y cada uno con lo que respondió

#### Scenario: Los papeles que adjuntó

- **GIVEN** alguien que adjuntó un documento en un envío
- **WHEN** descarga los ficheros
- **THEN** ese documento está en una carpeta con el número del envío y el nombre del formulario

#### Scenario: En su idioma

- **WHEN** alguien que lee la página en gallego descarga sus envíos
- **THEN** los títulos están en gallego, y también las preguntas de los formularios que lo tienen

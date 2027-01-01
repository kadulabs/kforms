# Cambios

## ADDED Requirements

### Requirement: Cómo se escribe cada dato

Kadu Forms debe (MUST) dejar elegir cómo se escribe cada dato de un documento, entre las maneras que tiene según su tipo, y enseñar un ejemplo de cada una. Una fecha puede ir en cifras o con el día de la semana; una cantidad, sin su unidad o en letra; unas opciones, todas con sus casillas; y un nombre o un texto corto, en mayúsculas.

#### Scenario: Un importe en letra

- **GIVEN** un certificado que dice dos veces el importe concedido
- **WHEN** quien lo escribe pulsa el segundo y elige «En letra»
- **THEN** en el texto se lee «Importe concedido, en letra»
- **AND** en el documento de una persona con 900 € sale «900 € (novecientos euros)»

#### Scenario: Casillas marcadas

- **GIVEN** un dato de una pregunta con tres opciones, solo en su línea
- **WHEN** se escribe «Todas las opciones, con casillas»
- **THEN** sale cada opción en una línea, con la casilla marcada en las que eligió esa persona

#### Scenario: Elegirlo con el teclado

- **GIVEN** el cursor justo detrás de una fecha
- **WHEN** se va a la barra, se abre «Cómo se escribe el dato» y se pasa por las maneras con las flechas
- **THEN** cada una se ve en el texto, y con Intro se vuelve a él

### Requirement: Cantidades en letra sólo donde se sabe

Kadu Forms debe (MUST) escribir las cantidades en letra sólo en castellano, catalán, gallego e inglés, y sólo las que son de euros, de un tanto por ciento o sin unidad. En los demás casos deben salir en cifras.

#### Scenario: Un certificado en euskera

- **GIVEN** un certificado con el importe en letra, traducido al euskera
- **WHEN** alguien lo lee en euskera
- **THEN** el importe sale en cifras

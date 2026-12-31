# filling

## ADDED Requirements

### Requirement: Lo que trae el enlace

Quien abre un enlace con respuestas debe (MUST) encontrarlas puestas, saber cuántas de cada página venían en él y poder cambiarlas. Lo que el formulario ya no admite no se debe (MUST NOT) tener en cuenta, ni impedir responder.

#### Scenario: Cambia una

- **GIVEN** un enlace con dos respuestas de la segunda página
- **WHEN** alguien llega a esa página
- **THEN** lee que dos respuestas venían en el enlace, y al cambiar una se envía lo que ha escrito

#### Scenario: Vuelve a abrir el mismo

- **GIVEN** alguien que ha cambiado una respuesta que venía en el enlace, y no ha terminado
- **WHEN** abre otra vez ese enlace
- **THEN** encuentra lo que escribió

#### Scenario: Abre otro distinto

- **GIVEN** alguien que empezó con el enlace de un sitio y escribió su nombre
- **WHEN** abre el de otro sitio
- **THEN** encuentra la respuesta del último, y su nombre como estaba

#### Scenario: Tiene que entrar

- **GIVEN** un formulario que pide la cuenta
- **WHEN** alguien abre un enlace con respuestas y entra
- **THEN** las encuentra puestas

#### Scenario: Una opción que ya no está

- **GIVEN** un enlace con una opción que se ha quitado del formulario
- **WHEN** alguien lo abre
- **THEN** la pregunta está sin responder, y el resto de lo que traía el enlace, puesto

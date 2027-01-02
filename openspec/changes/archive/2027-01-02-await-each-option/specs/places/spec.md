# Cambios

## MODIFIED Requirements

### Requirement: La última plaza es para una persona

Al enviar, el servidor debe (MUST) comprobar que queda sitio en lo elegido, también si llegan varios envíos a la vez. Al que no le queda no se le acepta, y quien lo envía debe (MUST) poder elegir otra cosa sin perder lo que ha escrito.

#### Scenario: Dos a la vez

- **GIVEN** un turno en el que queda una plaza
- **WHEN** dos personas lo eligen y envían a la vez
- **THEN** sólo se acepta un envío

#### Scenario: Se llena mientras alguien responde

- **GIVEN** alguien que ha elegido la última plaza y todavía no ha enviado
- **WHEN** otra persona la ocupa y la primera envía
- **THEN** la primera lee que lo que había elegido ya no está disponible, ve el turno completo, y lo demás que ha escrito sigue ahí

#### Scenario: Se envía dos veces lo mismo

- **GIVEN** alguien que ha ocupado la última plaza y no sabe si ha llegado
- **WHEN** su navegador lo envía otra vez
- **THEN** recibe el mismo número, y cuenta como una plaza

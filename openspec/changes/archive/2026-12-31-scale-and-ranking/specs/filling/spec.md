# filling

## ADDED Requirements

### Requirement: Responder una escala por filas

En una ventana ancha, una escala debe (MUST) verse como una tabla, con las opciones en columnas. Si no caben, cada fila debe (MUST) llevar debajo sus opciones escritas.

#### Scenario: En un móvil estrecho

- **WHEN** alguien abre una escala de cinco opciones en un móvil
- **THEN** lee cada opción junto a su marca, sin mover la página hacia los lados

#### Scenario: Se deja filas

- **GIVEN** una escala obligatoria con dos filas sin responder
- **WHEN** alguien pulsa **Siguiente**
- **THEN** ve señaladas esas dos filas, y desde el aviso de arriba llega a la primera

### Requirement: Poner en orden

Las opciones se deben (MUST) poder ordenar arrastrándolas y también con botones. Mientras alguien no las ordene ni diga que le vale el orden que hay, la pregunta debe (MUST) contar como sin
responder.

#### Scenario: Con el teclado

- **GIVEN** alguien que no usa ratón
- **WHEN** pulsa dos veces el botón **Bajar** de la primera opción
- **THEN** queda la tercera, el botón sigue elegido y un lector de pantalla dice en qué puesto está

#### Scenario: Le parece bien como está

- **GIVEN** una pregunta obligatoria sin ordenar
- **WHEN** alguien pulsa **Me vale este orden**
- **THEN** cuenta como respondida, con ese orden

#### Scenario: Con el dedo

- **WHEN** alguien arrastra una opción desde su asa hasta el principio
- **THEN** ve dónde va a quedar mientras la mueve, y al soltarla es la primera

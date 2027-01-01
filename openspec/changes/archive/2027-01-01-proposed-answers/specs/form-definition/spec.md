# Cambios

## MODIFIED Requirements

### Requirement: Preguntas que se calculan

Una pregunta de número, fecha, hora o texto debe (MUST) poder llevar una fórmula con las respuestas a preguntas que van antes. Su respuesta debe (MUST) ser lo que sale de la fórmula, con los decimales de la pregunta, salvo que sea sólo una propuesta. Lo que no aparece debe (MUST) contar como en blanco.

#### Scenario: El importe de un alojamiento

- **GIVEN** una pregunta que se calcula así: las noches por 60,5 si la habitación es doble, y por 40 si no
- **WHEN** alguien responde 3 noches y habitación doble
- **THEN** su respuesta es 181,5

#### Scenario: Falta una respuesta

- **GIVEN** esa misma pregunta
- **WHEN** alguien deja en blanco las noches
- **THEN** el importe queda sin responder, y no es 0

#### Scenario: Un sumando en blanco

- **GIVEN** una pregunta que suma el viaje, los taxis y las comidas
- **WHEN** alguien deja en blanco los taxis
- **THEN** sale la suma del viaje y las comidas

## ADDED Requirements

### Requirement: Un cálculo que sólo propone

La definición debe (MUST) poder decir que el resultado de un cálculo se puede cambiar. Entonces la respuesta debe (MUST) ser la que alguien escriba, comprobada como cualquier otra, y si no escribe ninguna, lo calculado. Las condiciones y los cálculos que dependan de ella deben (MUST) usar la que valga al final.

#### Scenario: Cambiar el importe cambia lo que aparece

- **GIVEN** un importe que se propone, y una pregunta que aparece desde 300 €
- **WHEN** sale 181,50 € y alguien escribe 310 €
- **THEN** su respuesta es 310, y aparece esa pregunta

#### Scenario: Hace falta y no se puede calcular

- **GIVEN** un importe obligatorio que se propone con las noches
- **WHEN** alguien deja en blanco las noches y el importe
- **THEN** se le pide el importe

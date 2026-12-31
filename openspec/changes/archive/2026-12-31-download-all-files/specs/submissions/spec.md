# submissions

## ADDED Requirements

### Requirement: Descargar todos los ficheros

Quien ve las respuestas debe (MUST) poder descargar a la vez todos los ficheros adjuntos, o sólo los de las respuestas encontradas, y debe (MUST) ver antes cuánto ocupan. Se debe (MUST) saber de qué
respuesta y de qué pregunta es cada uno.

#### Scenario: Descarga los de todas

- **GIVEN** un formulario con respuestas que llevan ficheros
- **WHEN** alguien pulsa **Descargar** y **Los ficheros**
- **THEN** recibe un `.zip` con una carpeta por respuesta, que tiene su número por nombre
- **AND** cada fichero lleva delante el nombre de su pregunta

#### Scenario: Ha buscado antes

- **GIVEN** una búsqueda que encuentra dos respuestas
- **WHEN** alguien descarga los ficheros
- **THEN** sólo recibe los de esas dos

#### Scenario: Dos ficheros con el mismo nombre

- **GIVEN** una respuesta con `Carta.pdf` y `carta.pdf` en la misma pregunta
- **WHEN** alguien descarga los ficheros
- **THEN** están los dos, y uno lleva un número detrás

#### Scenario: Nadie ha adjuntado nada

- **GIVEN** un formulario sin ningún fichero en sus respuestas
- **WHEN** alguien pulsa **Descargar**
- **THEN** no se le ofrece el `.zip`

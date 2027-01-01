# Cambios

## ADDED Requirements

### Requirement: Rellenar muchas desde una hoja de cálculo

Quien ve las respuestas debe (MUST) poder rellenar lo de la unidad en muchas a la vez con la hoja de cálculo que se descarga. Antes de guardar debe (MUST) leer qué va a cambiar, y se debe (MUST) guardar todo o nada. No debe (MUST NOT) cambiar nada más, ni borrar por una casilla en blanco. De las respuestas que no ve, no debe (MUST NOT) saber ni que existen.

#### Scenario: Los expedientes de todas

- **GIVEN** la hoja descargada, con un número de expediente escrito en dos de sus filas
- **WHEN** alguien la sube
- **THEN** lee esas dos respuestas con lo que se va a poner en cada una, y se guarda cuando lo dice

#### Scenario: Un importe demasiado alto

- **GIVEN** una hoja con cien filas, y en una de ellas un importe mayor que el máximo
- **WHEN** alguien la sube
- **THEN** lee en qué fila está y qué le pasa, y no se guarda ninguna

#### Scenario: Otra persona ha escrito mientras tanto

- **GIVEN** alguien que está leyendo qué va a cambiar
- **WHEN** otra persona rellena una de esas respuestas, y después la primera pulsa «Guardar»
- **THEN** no se guarda nada todavía, y lee otra vez qué va a cambiar

#### Scenario: Una que no ve

- **GIVEN** una persona que sólo ve las respuestas de una facultad
- **WHEN** sube una hoja con el número de una respuesta de otra
- **THEN** lee que no hay ninguna con ese número

#### Scenario: Guardada con otro programa

- **GIVEN** la hoja abierta y guardada con LibreOffice, sin las columnas de quien respondió y con las filas en otro orden
- **WHEN** alguien la sube
- **THEN** cada casilla va a su respuesta

### Requirement: Columnas con el mismo nombre

En la hoja de cálculo, el título de una columna de la unidad no debe (MUST NOT) ser igual que el de otra: si lo es, debe (MUST) llevar detrás «(unidad)».

#### Scenario: Dos importes

- **GIVEN** un formulario que pregunta el importe, y una pregunta de la unidad que se llama igual
- **WHEN** alguien descarga las respuestas
- **THEN** la columna de la unidad es «Importe (unidad)»

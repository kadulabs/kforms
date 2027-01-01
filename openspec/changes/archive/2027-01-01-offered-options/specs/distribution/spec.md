# Cambios

## ADDED Requirements

### Requirement: En papel, qué se puede marcar

Si las opciones de una pregunta dependen de otra, la hoja debe (MUST) juntar las que se ofrecen con las mismas respuestas y decir con cuáles, con el número de la otra pregunta.

#### Scenario: Los edificios en la hoja

- **GIVEN** una pregunta de edificio que depende del campus, que es la pregunta 1
- **WHEN** alguien imprime el formulario
- **THEN** sobre los edificios del norte lee «Si en la 1 has marcado «Campus norte»:»

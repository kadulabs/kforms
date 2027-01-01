# Cambios

## ADDED Requirements

### Requirement: Preguntas que se calculan

Una pregunta de número, fecha, hora o texto debe (MUST) poder llevar una fórmula con las respuestas a preguntas que van antes. Su respuesta debe (MUST) ser lo que sale de la fórmula, con los decimales de la pregunta. Lo que no aparece debe (MUST) contar como en blanco.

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

### Requirement: Fórmulas que no se pueden calcular

No se debe (MUST NOT) poder publicar un formulario con una fórmula vacía, mal escrita, que use una pregunta que va después o que ya no existe, o cuyo resultado no sea del tipo de la pregunta. Se debe (MUST) decir qué le pasa y dónde.

#### Scenario: Una fecha por dos

- **GIVEN** una fórmula que multiplica una fecha por 2
- **WHEN** alguien abre la página de publicar
- **THEN** lee que hace falta un número y hay una fecha, con un enlace a la fórmula

#### Scenario: La pregunta está después

- **GIVEN** un importe que se calcula con las noches
- **WHEN** alguien mueve la pregunta de las noches detrás del importe
- **THEN** no se puede publicar, y se dice que depende de una pregunta que está después

### Requirement: Una fórmula sólo calcula

Una fórmula no debe (MUST NOT) poder leer otra cosa que las respuestas a las preguntas que nombra y el día en que se responde. Debe (MUST) terminar siempre, y no se debe (MUST NOT) ejecutar como un programa.

#### Scenario: Una fórmula que intenta otra cosa

- **GIVEN** una definición con una fórmula que llama a una función que no está en la lista
- **WHEN** alguien intenta guardarla o publicarla
- **THEN** no se ejecuta nada, y se dice que no hay ninguna función con ese nombre

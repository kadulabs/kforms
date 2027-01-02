# Cambios

## ADDED Requirements

### Requirement: Contar sólo las que tienen una respuesta

Al pulsar una opción en un gráfico del resumen, se deben (MUST) contar sólo las respuestas que la tienen. Con varias opciones de una pregunta debe (MUST) valer cualquiera, y entre preguntas se deben (MUST) cumplir todas. La pregunta en la que se pulsa no se debe (MUST NOT) filtrar a sí misma. Siempre se debe (MUST) ver cuántas se cuentan y de cuántas.

#### Scenario: Qué dicen quienes han puesto un 1

- **GIVEN** una encuesta con 120 respuestas, 9 de ellas con un 1 en la valoración
- **WHEN** alguien pulsa el 1 en el gráfico de la valoración
- **THEN** lee «9 de 120 respuestas», y los textos de las demás preguntas son los de esas nueve personas
- **AND** en la valoración siguen estando los demás niveles

#### Scenario: Dos opciones de una pregunta y una de otra

- **WHEN** alguien pulsa «Derecho» y «Medicina» en la facultad, y «No» en «¿Volverás?»
- **THEN** se cuentan quienes son de cualquiera de las dos facultades y han respondido que no

#### Scenario: Con el teclado

- **WHEN** alguien llega a una opción con el tabulador y pulsa la barra espaciadora
- **THEN** se filtra igual que con el ratón, y se queda en esa opción

#### Scenario: Volver atrás

- **GIVEN** un resumen con dos filtros
- **WHEN** alguien pulsa «Atrás» en su navegador
- **THEN** queda sólo el primero

### Requirement: Contar sólo las de unas fechas

El resumen se debe (MUST) poder limitar a los últimos días o a los que hay entre dos fechas, las dos incluidas, en la zona horaria de la universidad. En una solicitud, lo que se tarda en resolver debe (MUST) ser lo de las que se resolvieron en esas fechas.

#### Scenario: Las respuestas de una semana

- **WHEN** alguien elige entre el 11 y el 17 de enero
- **THEN** se cuenta lo que llegó desde el principio del día 11 hasta el final del 17

#### Scenario: Una solicitud que llegó antes

- **GIVEN** una solicitud que llegó el 30 de diciembre y se aceptó el 5 de enero
- **WHEN** alguien elige las fechas de enero
- **THEN** cuenta en lo que se tarda en resolver, y no en los estados

### Requirement: Un filtro no cambia lo que se enseña a otras personas

Lo que se presenta y lo que se publica deben (MUST) ser siempre todas las respuestas. Mientras hay un filtro, el resumen no debe (MUST NOT) ofrecer presentarlo ni publicarlo. Al imprimirlo, debe (MUST) decir qué se ha contado.

#### Scenario: Una hoja en una reunión

- **GIVEN** un resumen sólo con las respuestas de Derecho
- **WHEN** alguien lo imprime
- **THEN** en la hoja pone que sólo se cuentan ésas

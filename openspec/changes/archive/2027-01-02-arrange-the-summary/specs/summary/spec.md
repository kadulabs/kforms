# Cambios

## ADDED Requirements

### Requirement: Elegir qué se ve primero en el resumen

Quien puede editar un formulario debe (MUST) poder elegir qué gráficos salen en su resumen, en qué orden y en qué apartados con título, y según qué pregunta se compara cada uno. Lo debe (MUST) ver así cualquiera que pueda ver el resumen, también sin publicar otra versión del formulario.

#### Scenario: Las cinco que importan

- **GIVEN** una encuesta de cuarenta preguntas con respuestas
- **WHEN** quien la edita elige cinco gráficos en dos apartados, y lo guarda
- **THEN** el resumen enseña sólo esos cinco, en ese orden y debajo de sus dos títulos

#### Scenario: El mismo gráfico de dos maneras

- **WHEN** pone dos veces la valoración, y la segunda comparada según la facultad
- **THEN** sale primero la de todas las personas, y después la de cada facultad

#### Scenario: Sin ratón

- **WHEN** alguien elige y ordena los gráficos sólo con el teclado y un lector de pantalla
- **THEN** puede hacer lo mismo, y se le dice en qué lugar queda cada uno

#### Scenario: Volver al de siempre

- **WHEN** pulsa «Volver al resumen de siempre»
- **THEN** el resumen tiene otra vez todas las preguntas, en el orden del formulario

### Requirement: Lo que no se ha elegido sigue estando

Quien ve un resumen con los gráficos elegidos debe (MUST) poder verlo entero, y volver. Lo que se está filtrando o comparando no debe (MUST NOT) cambiar al pasar de uno a otro.

#### Scenario: Verlo entero

- **GIVEN** un resumen con cinco gráficos elegidos, filtrado por una facultad
- **WHEN** alguien pulsa «Ver el resumen entero»
- **THEN** están todas las preguntas, sólo con las respuestas de esa facultad

#### Scenario: Una pregunta que ya no está

- **GIVEN** un gráfico elegido de una pregunta que se quita del formulario
- **WHEN** se publica la versión nueva
- **THEN** ese gráfico deja de salir entre los elegidos, y los demás siguen

# Cambios

## ADDED Requirements

### Requirement: Las horas, sin decir la de nadie

De una pregunta de hora no se debe (MUST NOT) publicar la primera ni la última. Los tramos de los extremos se deben (MUST) juntar hasta que haya al menos tres personas. Al elegir qué se publica, estas preguntas deben (MUST) empezar sin marcar.

#### Scenario: Alguien llega antes que nadie

- **GIVEN** una persona que llega a las 09:00, cinco a las 10:00 y cuatro a las 11:00
- **WHEN** alguien lee los resultados publicados
- **THEN** ve que seis llegan a las «10:00 o antes», y no que una llega a las 09:00

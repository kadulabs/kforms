# Cambios

## ADDED Requirements

### Requirement: Escribir cómo se calcula una columna

En las propiedades de una tabla se debe (MUST) poder decir que una columna se calcula, y escribir su fórmula con los nombres de las demás columnas. Se deben (MUST) ofrecer las columnas que van antes y las preguntas que van antes de la tabla. Lo que esté mal se debe (MUST) decir en esa columna.

#### Scenario: Añadir una columna a la fórmula

- **GIVEN** una tabla con las columnas «Kilómetros» e «Importe»
- **WHEN** alguien marca que el importe se calcula y elige «Kilómetros» en la lista
- **THEN** en la fórmula pone `[Kilómetros]`, y puede probarla sin publicar

#### Scenario: Mover delante la que se calcula

- **GIVEN** esa fórmula ya escrita
- **WHEN** alguien sube «Importe» por encima de «Kilómetros»
- **THEN** lee en esa columna que usa una que está después

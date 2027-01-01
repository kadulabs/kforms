# Cambios

## MODIFIED Requirements

### Requirement: Lo que hace falta para llegar a un estado

Una solicitud no debe (MUST NOT) pasar a un estado si falta por rellenar alguna pregunta de la unidad que le hace falta. Quien la quiere pasar debe (MUST) verlas al hacerlo, también las que ya tienen respuesta, y poder rellenarlas ahí mismo. Una que no se ve con lo que se respondió no hace falta.

#### Scenario: Aceptar sin decir cuánto

- **GIVEN** una solicitud en la que «Importe concedido» hace falta para aceptarla, y está en blanco
- **WHEN** alguien pulsa «Aceptar» y confirma
- **THEN** no se acepta, y se le pide el importe en esa misma ventana

#### Scenario: Para denegarla no hace falta

- **GIVEN** la misma solicitud
- **WHEN** alguien la deniega y escribe por qué
- **THEN** está denegada, sin ningún importe

#### Scenario: La pregunta se publica después

- **GIVEN** una solicitud ya aceptada
- **WHEN** se publica una pregunta nueva que hace falta para aceptarlas
- **THEN** sigue aceptada, y la pregunta está sin responder

#### Scenario: Aceptar mientras se guarda

- **GIVEN** alguien que acaba de escribir el importe y ha pulsado «Guardar»
- **WHEN** pulsa «Aceptar» antes de que se haya guardado
- **THEN** se abre la ventana de aceptar en cuanto se guarda, con ese importe

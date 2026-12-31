# filling

## ADDED Requirements

### Requirement: Cada persona, sus preguntas

Lo que depende de una respuesta debe (MUST) aparecer o desaparecer al darla, sin cambiar de página. Si algo aparece se debe (MUST) decir a quien usa un lector de pantalla, y el foco no se debe (MUST NOT)
mover.

#### Scenario: Marca que sí

- **GIVEN** una pregunta que sólo aparece si se ha marcado «Sí»
- **WHEN** alguien marca «Sí»
- **THEN** la pregunta aparece debajo, y se dice que hay una más

#### Scenario: Marca otra cosa y vuelve

- **GIVEN** alguien que ha respondido una pregunta que ha aparecido
- **WHEN** marca «No» y después «Sí» otra vez
- **THEN** encuentra lo que había escrito

### Requirement: Un camino para cada persona

La lista de pasos debe (MUST) enseñar sólo las páginas de quien responde, y debe (MUST) decir que lo demás depende de sus respuestas mientras no se sepa.

#### Scenario: Una respuesta que termina

- **GIVEN** una respuesta que lleva a terminar
- **WHEN** alguien la marca y termina la página
- **THEN** pasa a revisar lo respondido, sin ver las demás páginas

#### Scenario: Vuelve atrás

- **GIVEN** alguien que ha saltado de la página 1 a la 3
- **WHEN** pulsa «Anterior»
- **THEN** vuelve a la 1

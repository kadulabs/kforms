# Cambios

## ADDED Requirements

### Requirement: Las versiones publicadas

Quien edita el formulario debe (MUST) poder ver todas sus versiones, desde la última, con quién publicó cada una, cuándo y qué cambió. Debe (MUST) poder abrir cualquiera como en la vista previa. Nadie más las debe (MUST NOT) ver.

#### Scenario: Qué cambió cada vez

- **GIVEN** un formulario publicado tres veces
- **WHEN** quien lo edita abre «Versiones»
- **THEN** ve las tres, cuál está en uso y qué cambió en cada una respecto a la de antes

#### Scenario: Cómo era

- **WHEN** quien lo edita pulsa «Ver» en una versión
- **THEN** la puede rellenar como se respondía, sin que se envíe ni se guarde nada

#### Scenario: Sin publicar

- **GIVEN** un borrador que nunca se ha publicado
- **WHEN** quien lo edita abre «Versiones»
- **THEN** la página dice que todavía no hay ninguna

### Requirement: Recuperar una versión

Se debe (MUST) poder poner en el editor lo que decía cualquier versión. No se debe (MUST NOT) publicar por ello. Si en el editor hay algo sin publicar que se perdería, se debe (MUST) preguntar antes. Se debe (MUST) poder deshacer.

#### Scenario: Volver atrás

- **GIVEN** un formulario publicado dos veces
- **WHEN** alguien recupera la primera versión
- **THEN** el editor tiene lo que decía, y quien responde sigue viendo la segunda hasta que se publique

#### Scenario: Con algo sin publicar

- **GIVEN** un formulario publicado y dos cambios sin publicar
- **WHEN** alguien pulsa «Recuperar» en una versión
- **THEN** la página dice que los dos cambios se pierden, y no hace nada hasta que se confirma

#### Scenario: Mientras otra persona lo cambia

- **GIVEN** la página «Versiones» abierta
- **WHEN** otra persona cambia el formulario y se pulsa «Recuperar»
- **THEN** no se recupera, la página dice por qué y lo de la otra persona se queda como está

### Requirement: Una nota sobre cada versión

Al publicar otra versión se debe (MUST) poder escribir una nota sobre ella. Sólo la deben (MUST) leer las personas que editan el formulario.

#### Scenario: Por qué se cambió

- **GIVEN** alguien que publica con la nota «Añadimos el turno de tarde»
- **WHEN** otra persona que edita el formulario abre «Versiones»
- **THEN** la lee junto a esa versión

### Requirement: Deshacer un cambio de la ayuda

De una versión que sólo cambió la ayuda se debe (MUST) leer qué decía cada texto antes y qué dice ahora. Se debe (MUST) poder deshacer y que quede publicado, sin tocar lo que se ha publicado después. Si esos textos se han vuelto a cambiar, no se debe (MUST NOT) poder.

#### Scenario: Días después

- **GIVEN** un cambio de la ayuda, y después otra versión con una pregunta nueva
- **WHEN** alguien deshace el cambio de la ayuda
- **THEN** quien responde lee la ayuda de antes y la pregunta nueva

#### Scenario: Se ha vuelto a cambiar

- **GIVEN** una ayuda que se ha cambiado dos veces
- **WHEN** alguien mira el primer cambio
- **THEN** pone que después se ha vuelto a cambiar, y sólo se puede deshacer el segundo

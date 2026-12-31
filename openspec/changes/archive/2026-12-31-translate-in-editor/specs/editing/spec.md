# editing

## ADDED Requirements

### Requirement: Traducir un formulario

Quien edita debe (MUST) poder añadir idiomas y escribir en cada uno todos los textos que lee una persona, viendo el original al lado. Debe (MUST) saber cuántos faltan y poder ver sólo esos. Un idioma no se ofrece a
quien responde hasta que quien edita lo dice. Se debe (MUST) guardar solo y poder deshacerse, como lo demás.

#### Scenario: Añade el inglés

- **GIVEN** un formulario en castellano
- **WHEN** quien lo edita añade el inglés y traduce el título
- **THEN** ve cuántos textos faltan, y quien responde no ve ningún idioma nuevo
- **AND** al ofrecerlo y publicarlo, quien tiene el navegador en inglés lee el título traducido y lo demás en castellano

#### Scenario: Sólo lo que falta

- **GIVEN** una pregunta traducida, con dos opciones sin traducir
- **WHEN** quien edita pide ver lo que está sin traducir
- **THEN** ve las dos opciones y, para saber de qué son, la pregunta
- **AND** una que acaba de traducir no desaparece mientras sigue ahí

#### Scenario: Un texto con formato

- **GIVEN** una pregunta con una palabra en negrita
- **WHEN** alguien la traduce
- **THEN** puede poner en negrita la palabra que corresponda en el otro idioma

#### Scenario: Quita un idioma

- **WHEN** quien edita quita un idioma que tiene traducciones
- **THEN** se le dice cuántas se borran y que las respuestas que hayan llegado en él se quedan
- **AND** se puede deshacer

### Requirement: Lo que se repite se traduce una vez

Al terminar de escribir una traducción, los demás textos que dicen lo mismo en el original y que no tenían ninguna, o tenían la misma, deben (MUST) quedar igual. Se debe (MUST) decir cuántos son y poder dejarlo sólo en ése.

#### Scenario: Las mismas opciones en dos preguntas

- **GIVEN** dos preguntas con la opción «De acuerdo»
- **WHEN** alguien la traduce en la primera
- **THEN** la segunda queda traducida, y pone que se ha puesto en otra igual
- **AND** con «Sólo aquí», la segunda vuelve a estar como estaba

### Requirement: Saber que el original ha cambiado

Si el original de una traducción dice otra cosa que cuando se tradujo, se debe (MUST) decir, y se debe (MUST) ver qué ha cambiado. La traducción no se quita: quien edita la corrige o dice que sigue valiendo.

#### Scenario: De dos a tres

- **GIVEN** una ayuda traducida que decía «Hasta dos.»
- **WHEN** en el original pasa a decir «Hasta tres.»
- **THEN** su traducción sale como antigua, con «dos» tachado y «tres» marcado
- **AND** deja de salir así al corregirla, o al decir que sigue valiendo

#### Scenario: Duplica una pregunta traducida

- **WHEN** alguien duplica una pregunta que está traducida
- **THEN** la copia también lo está

# next-forms Specification

## Purpose

Decir qué formulario va después de otro, para que quien responde siga sin volver a escribir sus datos y la unidad vea qué envío viene de cuál.

## Requirements

### Requirement: Decir qué formulario va después

Quien edita un formulario debe (MUST) poder ofrecer hasta cinco a quien lo ha enviado, y quitarlos. De cada uno se debe (MUST) poder elegir con qué empieza cada pregunta y, si el primero es una solicitud, en qué estados se ofrece. Sólo se debe (MUST) poder elegir un formulario que esa persona ya puede ver. Vale al momento, sin publicar.

#### Scenario: La justificación de una ayuda

- **GIVEN** una solicitud de ayuda y un formulario para justificarla, los dos de la misma persona
- **WHEN** esa persona lo añade en los ajustes de la ayuda
- **THEN** ya está marcado que se ofrezca cuando esté aceptada, y las preguntas que se llaman igual ya están emparejadas

#### Scenario: Un formulario de otra persona

- **GIVEN** un formulario que quien edita no puede ver
- **WHEN** intenta ofrecerlo con su dirección
- **THEN** el servidor responde que no existe

#### Scenario: Lo que no puede empezar con nada

- **WHEN** alguien elige con qué empieza cada pregunta
- **THEN** no están las de adjuntar ficheros, las de aceptar un texto, las valoraciones ni las que se calculan

### Requirement: Empezar con los datos ya puestos

Quien ha enviado el primero debe (MUST) encontrar el siguiente en la página de ese envío y al terminar de enviarlo, si puede responderlo en ese momento. Debe (MUST) empezar con lo elegido, decir en cada página cuántas respuestas vienen de ahí y dejar cambiarlas. No se debe (MUST NOT) perder sin preguntar otra respuesta a medias.

#### Scenario: Una ayuda concedida

- **GIVEN** una ayuda recibida, y otro formulario que se ofrece cuando está aceptada
- **WHEN** la unidad escribe cuánto concede y la acepta
- **THEN** quien la pidió ve el otro formulario en esa página, y empieza con su nombre y con lo concedido

#### Scenario: Ya lo ha respondido

- **GIVEN** un formulario que admite una respuesta por persona
- **WHEN** quien ya lo ha respondido vuelve al primer envío
- **THEN** no se le ofrece

#### Scenario: Con otro a medias

- **GIVEN** alguien que tiene a medias una respuesta del segundo formulario
- **WHEN** pulsa **Empezar**
- **THEN** se le pregunta antes si quiere perderla

#### Scenario: Lo que sólo lee la unidad

- **GIVEN** una pregunta de la unidad que no lee quien la envió
- **WHEN** empieza el segundo formulario
- **THEN** ese dato no llega a su navegador

### Requirement: Unir los dos envíos

Si en los dos formularios se sabe quién responde, o en ninguno, los dos envíos deben (MUST) quedar unidos, y desde cada uno se debe (MUST) ver el otro. Si uno es anónimo, no se deben (MUST NOT) unir ni llevar ningún dato de uno a otro. Si sólo uno pide la cuenta, no se deben (MUST NOT) unir ni llevar el número. Nadie debe (MUST NOT) poder unir el suyo al de otra persona.

#### Scenario: Ir de una justificación a su ayuda

- **GIVEN** una justificación que se empezó desde una ayuda
- **WHEN** quien gestiona los dos formularios la abre
- **THEN** ve de qué ayuda viene y llega a ella con un enlace

#### Scenario: Quien sólo ve uno de los dos

- **WHEN** alguien que sólo ve las respuestas del segundo formulario abre una
- **THEN** lee el número y el título del primero, sin enlace ni respuestas

#### Scenario: Una encuesta anónima después de un curso

- **GIVEN** una inscripción con nombre y una encuesta anónima que se ofrece después
- **WHEN** alguien responde la encuesta desde su inscripción
- **THEN** la encuesta empieza en blanco, y no queda escrito en ningún sitio de qué inscripción viene

#### Scenario: Con la clave de otra persona

- **WHEN** alguien envía el segundo formulario diciendo que va después de un envío que no es suyo
- **THEN** se guarda sin unir a ninguno

#### Scenario: Buscar por el número del primero

- **WHEN** quien gestiona el segundo formulario busca el número de una ayuda
- **THEN** encuentra lo que se envió después de ella, y en la descarga ese número está en su columna

### Requirement: Qué se lee del otro formulario

Quien edita el primero y no gestiona el segundo sólo debe (MUST) leer de éste lo que lee quien lo responde. Si está sin publicar, sólo su título.

#### Scenario: Es de otra persona del servicio

- **GIVEN** un formulario que otra persona ha puesto después del suyo, con preguntas para la unidad
- **WHEN** lo abre quien sólo edita el primero
- **THEN** no llegan a su navegador las preguntas de la unidad ni las respuestas correctas

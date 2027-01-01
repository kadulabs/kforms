# deliveries Specification

## Purpose

Repartir a cada persona lo suyo, como un certificado o una calificación, con los datos que escribe la unidad en una hoja de cálculo.

## Requirements

### Requirement: Un formulario que no responde nadie

Quien puede cambiar un formulario debe (MUST) poder elegir que no lo responda nadie. Entonces no se debe (MUST NOT) poder enviar nada, ni con su dirección ni de otra forma, y lo demás que se decide sobre quien responde no cuenta. Al elegir otra vez quién puede responder, vuelve a estar como estaba.

#### Scenario: Con la dirección de antes

- **GIVEN** un formulario que recibía respuestas y ahora lo rellena la unidad
- **WHEN** alguien envía la que tenía a medias
- **THEN** no se guarda, y la página dice que no se puede responder

#### Scenario: En la página de inicio

- **GIVEN** un formulario que salía en la página de inicio
- **WHEN** se elige que lo rellene la unidad
- **THEN** ya no sale

### Requirement: Añadir desde una hoja de cálculo

Quien puede cambiar el formulario debe (MUST) poder añadir muchas personas con una hoja de cálculo: una fila por persona, con su correo y una columna por pregunta. Antes de guardar debe (MUST) ver qué va a leer cada una y cuántas no han entrado nunca. Se guardan todas o ninguna.

#### Scenario: Los asistentes a un curso

- **GIVEN** una hoja con el correo, el nombre y las horas de doscientas personas
- **WHEN** alguien la elige
- **THEN** ve las primeras y cuántas son, y no se guarda nada hasta que lo confirma

#### Scenario: Algo está mal

- **GIVEN** una hoja en la que a una fila le falta el correo y en otra las horas pasan del máximo
- **WHEN** se elige
- **THEN** no se guarda ninguna, y se dice en qué fila está cada cosa y qué le pasa

#### Scenario: Ha cambiado mientras tanto

- **GIVEN** alguien que está viendo qué va a cambiar
- **WHEN** otra persona cambia una de esas filas y después se confirma
- **THEN** no se guarda nada, y se enseña qué cambiaría ahora

### Requirement: Volver a subir la hoja

Una fila con el número de una que ya está la debe (MUST) cambiar. Una sin número, igual que otra de la misma persona, no se debe (MUST NOT) repetir. Lo que envió una persona por su cuenta, o es de otro correo, no se debe (MUST NOT) cambiar así.

#### Scenario: Faltaba alguien

- **GIVEN** una hoja que ya se ha subido
- **WHEN** se le añade una fila al final y se sube entera
- **THEN** sólo se añade esa persona

#### Scenario: Dos cursos

- **GIVEN** una persona que ya tiene un certificado de este formulario
- **WHEN** se sube otra fila con su correo y otros datos
- **THEN** tiene los dos

### Requirement: Cada persona lee sólo lo suyo

Lo que se añade debe (MUST) leerlo la persona que entra con ese correo, si está comprobado, en la dirección del formulario y en «Mis envíos», con sus documentos. No debe (MUST NOT) saber nada de las demás. Quien no tiene nada debe (MUST) leer con qué correo ha entrado.

#### Scenario: Entra por primera vez

- **GIVEN** una fila para un correo con el que nadie había entrado nunca
- **WHEN** esa persona entra con él
- **THEN** encuentra lo suyo

#### Scenario: Con otra cuenta

- **GIVEN** alguien que ha entrado con un correo que no es el de su fila
- **WHEN** abre la dirección del formulario
- **THEN** lee que no hay nada para ese correo, y puede entrar con otra cuenta

#### Scenario: Sin haber entrado

- **WHEN** alguien abre la dirección sin entrar con su cuenta
- **THEN** sólo ve de qué es el formulario y dónde entrar

### Requirement: Para quién es cada una

Quien ve las respuestas de un formulario así debe (MUST) saber para quién es cada una, aunque esa persona no haya entrado nunca: en la tabla, al abrirla, al buscar y en las descargas.

#### Scenario: Buscar a alguien

- **GIVEN** un formulario con doscientas personas
- **WHEN** alguien busca un correo
- **THEN** encuentra lo que se ha añadido para él

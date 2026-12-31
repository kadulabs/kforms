# Cambios

## ADDED Requirements

### Requirement: Dar por buena una respuesta que nadie había pensado

En una pregunta de texto que se corrige sola, quien edita el formulario debe (MUST) poder decir que algo que se ha respondido también es correcto. Debe (MUST) valer para todas las personas que han puesto lo mismo, con la versión que sea, y para quien responda después, sin publicar otra vez. Los puntos que ha puesto una persona no deben (MUST NOT) cambiar.

#### Scenario: Cuatro personas lo dicen con otras palabras

- **GIVEN** cuatro personas que han escrito «hoja de seguridad», que no es ninguna de las correctas
- **WHEN** quien edita pulsa **Dar por buena**
- **THEN** las cuatro la tienen acertada, y se lee que sube la nota de 4 personas

#### Scenario: Responde alguien después

- **GIVEN** una respuesta que se ha dado por buena
- **WHEN** otra persona la escribe y envía el cuestionario
- **THEN** la tiene acertada

#### Scenario: Una de ellas ya tenía puntos

- **GIVEN** una persona a la que se le han puesto a mano los puntos de esa pregunta
- **WHEN** se da por buena lo que respondió
- **THEN** conserva los puntos que se le habían puesto

#### Scenario: Quien sólo corrige

- **GIVEN** alguien que puede ver las respuestas, y no editar el formulario
- **WHEN** abre esa pregunta en **Corregir**
- **THEN** ve lo que se ha respondido, y no puede darlo por bueno

### Requirement: Dejar de dar por buena una respuesta

Lo que se ha dado por bueno se debe (MUST) poder quitar, en el momento y más adelante. Entonces debe (MUST) dejar de valer para todas las personas que lo han puesto. Una respuesta que ya era correcta al publicar no se debe (MUST NOT) poder quitar desde aquí.

#### Scenario: Se ha pulsado sin querer

- **GIVEN** una respuesta que se acaba de dar por buena
- **WHEN** se pulsa **Deshacer**
- **THEN** cada persona tiene la nota que tenía, y el formulario está como antes

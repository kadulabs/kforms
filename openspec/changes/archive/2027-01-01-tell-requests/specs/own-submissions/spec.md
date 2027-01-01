# Cambios

## ADDED Requirements

### Requirement: Seguir una solicitud con un enlace

Quien envía una solicitud sin que se guarde su nombre debe (MUST) recibir al terminar un enlace para ver en qué está, sin entrar con ninguna cuenta. Debe (MUST) leer que quien lo tenga puede ver lo que ha respondido, y que no vuelve a salir. El enlace sólo debe (MUST) abrir esa solicitud, y nada si el formulario se ha eliminado o ya no es una solicitud.

#### Scenario: Alguien de fuera de la universidad

- **GIVEN** alguien que envía una solicitud sin cuenta y copia el enlace
- **WHEN** la aceptan y abre el enlace
- **THEN** lee que está aceptada y el comentario, si es para quien la envió

#### Scenario: Un ordenador de varias personas

- **GIVEN** alguien que envía una solicitud sin cuenta en una biblioteca y se va
- **WHEN** otra persona vuelve atrás en el navegador
- **THEN** no encuentra el enlace

#### Scenario: Un trámite anónimo

- **GIVEN** una solicitud con respuestas anónimas
- **WHEN** alguien la envía
- **THEN** tiene su enlace, y quien la revisa no sabe de quién es

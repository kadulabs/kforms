# Cambios

## ADDED Requirements

### Requirement: La nota en Mis envíos

En un cuestionario, quien vuelve a leer lo que envió debe (MUST) ver lo que se pueda saber de su nota en ese momento.

#### Scenario: Quien lo creó ha cambiado de idea

- **GIVEN** alguien que vio su nota al enviar
- **WHEN** quien creó el cuestionario elige que no se vea nada, y esa persona abre su envío
- **THEN** lee lo que respondió, sin la nota

### Requirement: Si se ve la nota no se cambia

Lo enviado en un cuestionario no se debe (MUST NOT) poder cambiar mientras quien responde vea su nota.

#### Scenario: Ha visto qué ha fallado

- **GIVEN** un cuestionario que permitía cambiar lo enviado, y en el que ahora se ve la nota
- **WHEN** alguien abre su envío
- **THEN** no puede cambiarlo, y en los ajustes se lee por qué

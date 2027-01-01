# Cambios

## ADDED Requirements

### Requirement: Notas internas

Quien ve las respuestas debe (MUST) poder escribir notas en cada una, y leer las de las demás personas con quién las escribió y cuándo. No las debe (MUST NOT) leer quien la envió, ni recibir ningún aviso. En la tabla se debe (MUST) saber cuáles tienen alguna.

#### Scenario: Dos personas en la misma unidad

- **GIVEN** una respuesta en la que alguien ha apuntado que ya ha llamado
- **WHEN** otra persona que ve las respuestas la abre
- **THEN** lee la nota, quién la escribió y cuándo

#### Scenario: Quien la envió

- **GIVEN** una solicitud con notas
- **WHEN** quien la envió la abre en «Mis envíos» o con su enlace
- **THEN** no hay nada que diga que las tiene

#### Scenario: Pasar a otra con una nota a medias

- **GIVEN** alguien que ha empezado una nota y pasa a otra respuesta
- **WHEN** vuelve a la primera
- **THEN** sigue teniendo lo que había escrito

### Requirement: Quitar una nota

Una nota no se puede cambiar. La debe (MUST) poder quitar quien la escribió, y también la persona de la que es el formulario, después de confirmarlo. Con la respuesta se deben (MUST) eliminar sus notas.

#### Scenario: En la respuesta que no era

- **GIVEN** alguien que ha escrito una nota en otra respuesta por error
- **WHEN** pulsa «Quitar» y lo confirma
- **THEN** ya no está en ningún sitio

#### Scenario: La de otra persona

- **GIVEN** alguien que sólo puede ver las respuestas
- **WHEN** lee una nota que no es suya
- **THEN** no la puede quitar

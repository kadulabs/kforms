# editing

## ADDED Requirements

### Requirement: Poner una imagen

Quien edita debe (MUST) poder poner, cambiar y quitar la imagen de un bloque, de una pregunta y de cada opción, elegir en las dos primeras si va pequeña o a lo ancho, y escribir lo que se ve en ella.
Una foto no debe (MUST NOT) llevar los datos ocultos de dónde y con qué se hizo.

#### Scenario: Una foto de un móvil

- **GIVEN** una foto grande, que dice dónde se hizo
- **WHEN** quien edita la pone en una pregunta
- **THEN** se ve en la página, derecha, y se le pide que escriba lo que se ve
- **AND** la que se guarda es más pequeña y no dice dónde se hizo

#### Scenario: En las opciones

- **GIVEN** una pregunta con tres opciones
- **WHEN** quien edita pone una imagen en la primera
- **THEN** las tres se ven como imágenes, y a las otras dos se les guarda el sitio

#### Scenario: Otra cosa

- **WHEN** quien edita elige un fichero que no es un JPG, un PNG ni un WebP
- **THEN** se le dice cuáles valen, y lo que había sigue igual

#### Scenario: Se quita y se deshace

- **GIVEN** una pregunta con una imagen
- **WHEN** quien edita la quita y pulsa deshacer
- **THEN** la imagen vuelve, con su texto

### Requirement: Una imagen que ya no hace falta

Una imagen que no está en ningún borrador ni en ninguna versión publicada debe (MUST) borrarse a los siete días. Una de una versión anterior no se debe (MUST NOT) borrar.

#### Scenario: Se quitó hace ocho días

- **GIVEN** una imagen que se quitó de un borrador hace ocho días, y otra que está en una versión publicada que ya no es la última
- **WHEN** pasa el tiempo
- **THEN** la primera ya no existe, y la segunda sí

# form-definition

## ADDED Requirements

### Requirement: El aspecto en la definición

La definición de un formulario debe (MUST) poder decir su tema o su color, cómo es su portada, y sus imágenes de cabecera, de logotipo y de fondo. Todo se debe (MUST) poder omitir, y
entonces el formulario se ve como dice la universidad. Sus imágenes deben (MUST) guardarse, descargarse y cargarse como las de las preguntas.

#### Scenario: Llevar un formulario con aspecto propio a otra universidad

- **GIVEN** un formulario con el tema «Teja» y una imagen de cabecera
- **WHEN** alguien descarga su definición y crea otro con ella en otra instalación
- **THEN** se ve con el mismo tema y la misma imagen
- **AND** arriba está el nombre o el logotipo de la otra universidad

#### Scenario: Una imagen de cabecera sin explicar

- **GIVEN** una imagen de cabecera de la que no se dice qué se ve, ni que es sólo un adorno
- **WHEN** alguien intenta publicar el formulario
- **THEN** no se publica, y se dice qué falta

#### Scenario: Un color mal escrito

- **WHEN** alguien carga una definición cuyo color es `rojo`
- **THEN** se dice que ese dato está mal, y no se crea nada

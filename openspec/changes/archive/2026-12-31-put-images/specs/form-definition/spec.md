# form-definition

## ADDED Requirements

### Requirement: Imágenes en la definición

Un bloque, una pregunta y cada opción de las preguntas de elegir deben (MUST) poder tener una imagen, con su tamaño y con lo que se ve en ella. En un bloque y en una pregunta, un formulario no se debe
(MUST NOT) poder publicar si no pone lo que se ve ni dice que es sólo un adorno.

#### Scenario: Falta lo que se ve

- **GIVEN** una pregunta con una imagen, sin nada más
- **WHEN** se revisa el formulario
- **THEN** se dice que falta poner lo que se ve en ella, y lleva al sitio donde se escribe

#### Scenario: Es un adorno

- **GIVEN** un bloque con una imagen que es sólo un adorno
- **WHEN** se revisa el formulario
- **THEN** no falta nada

### Requirement: Las imágenes van con la definición

El fichero de una definición debe (MUST) llevar dentro sus imágenes. Al crear un formulario con él se debe (MUST) comprobar que están todas y que son las que dice.

#### Scenario: De una universidad a otra

- **GIVEN** la definición de un formulario con imágenes, descargada de otra instalación
- **WHEN** alguien crea uno con ese fichero
- **THEN** el nuevo se ve igual, sin pedir nada a la otra instalación

#### Scenario: Una imagen que no vale

- **GIVEN** un fichero donde una de las imágenes está estropeada
- **WHEN** alguien intenta crear un formulario con él
- **THEN** se dice que una de sus imágenes no se puede abrir, y no se crea nada

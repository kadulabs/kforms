# Cambios

## ADDED Requirements

### Requirement: Elegir cómo tiene que ser un texto

En las propiedades de un texto y de un correo se debe (MUST) poder elegir de una lista qué se admite, y escribir los textos de esa regla. Cambiar de regla no debe (MUST NOT) perder los que ya estaban escritos.

#### Scenario: Dos códigos

- **GIVEN** una pregunta de texto
- **WHEN** alguien elige «Lo que empiece por…», escribe `TFG-`, pulsa Intro y escribe `TFM-`
- **THEN** la pregunta admite lo que empieza por cualquiera de los dos

#### Scenario: Una regla a medias

- **GIVEN** un correo con «Lo que acabe en…» y ningún texto escrito
- **WHEN** alguien lo va a publicar
- **THEN** no se publica, y un enlace lleva al hueco que falta

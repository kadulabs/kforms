# brand Specification

## Purpose

El color y el logotipo de la universidad: dónde se ven, y cómo se siguen leyendo los textos con cualquiera de ellos.

## Requirements

### Requirement: El color de la universidad

Los botones, los enlaces, lo elegido y el foco se deben (MUST) ver con el color de la universidad en todas las páginas, también en la de entrar. Con cualquier
color, los textos deben (MUST) tener un contraste de 4,5 a 1, y los bordes y el foco, de 3 a 1.

#### Scenario: Un color claro

- **GIVEN** una universidad cuyo color es un amarillo claro
- **WHEN** alguien abre un formulario
- **THEN** los botones son de ese amarillo, con el texto oscuro
- **AND** los enlaces usan un tono más oscuro, que se lee sobre blanco

#### Scenario: Sin color

- **WHEN** la instalación no dice ninguno
- **THEN** se usa el de Kadu Forms

### Requirement: El logotipo de la universidad

El logotipo se debe (MUST) ver en la página de inicio, al rellenar un formulario, al gestionarlos, en la página de entrar y en el resguardo impreso. El nombre de
la universidad debe (MUST) estar siempre también como texto, para quien no ve la imagen, y una sola vez.

#### Scenario: Apaisado, con el nombre dentro

- **GIVEN** un logotipo que mide tres veces más de ancho que de alto
- **WHEN** alguien abre un formulario
- **THEN** ve sólo el logotipo
- **AND** un lector de pantalla dice el nombre de la universidad

#### Scenario: Un escudo

- **GIVEN** un logotipo tan ancho como alto
- **WHEN** alguien abre un formulario
- **THEN** ve el logotipo y, al lado, el nombre

#### Scenario: Hecho para fondo oscuro

- **GIVEN** un logotipo blanco, que se ha puesto diciendo que es para fondo oscuro
- **WHEN** alguien abre un formulario
- **THEN** lo ve sobre una placa oscura

#### Scenario: Sin logotipo

- **WHEN** la instalación no tiene ninguno
- **THEN** se ve el nombre escrito

# filling

## ADDED Requirements

### Requirement: Responder un formulario con su aspecto

El formulario se debe (MUST) ver con los colores, las imágenes y la portada que ha elegido quien lo creó. El nombre o el logotipo de la universidad y las ayudas de lectura deben (MUST) estar
siempre arriba. Con cualquier tema y cualquier color, los textos deben (MUST) tener un contraste de 4,5 a 1. Ninguna imagen debe (MUST NOT) quedar debajo de un texto.

#### Scenario: Con una imagen de fondo

- **GIVEN** un formulario con una imagen de fondo
- **WHEN** alguien lo abre en una ventana ancha
- **THEN** la ve alrededor de las preguntas, que están sobre su propio fondo
- **AND** en un móvil ni se ve ni se descarga

#### Scenario: Una imagen de cabecera, sin verla

- **GIVEN** una imagen de cabecera de la que se ha escrito qué se ve
- **WHEN** alguien abre el formulario con un lector de pantalla
- **THEN** oye lo que se ha escrito

### Requirement: Dónde se lee de qué va

La portada debe (MUST) poder estar al lado de las preguntas, encima de ellas, en una página aparte o quedarse en el título. En todas se debe (MUST) poder leer la descripción, a quién va dirigido,
quién es responsable y cómo se contacta antes de responder.

#### Scenario: En una página aparte

- **GIVEN** un formulario con la portada en una página aparte
- **WHEN** alguien lo abre
- **THEN** lee de qué va, sin ninguna pregunta, y llega a la primera al pulsar «Empezar»

#### Scenario: Vuelve a un formulario a medias

- **GIVEN** alguien que ya había respondido algo
- **WHEN** lo abre otra vez y llega a la página aparte
- **THEN** el botón dice «Seguir», y lo que había escrito sigue ahí

#### Scenario: Una página aparte con tiempo máximo

- **GIVEN** un formulario con tiempo máximo y la portada en una página aparte
- **WHEN** alguien lo abre
- **THEN** hay una sola página antes de las preguntas, que dice de qué va y cuánto tiempo hay

#### Scenario: Sólo el título

- **GIVEN** un formulario cuya portada es sólo el título
- **WHEN** alguien pulsa «De qué va»
- **THEN** lee la descripción y el contacto, sin salir de la página

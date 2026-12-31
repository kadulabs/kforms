# installation

## ADDED Requirements

### Requirement: Poner el color y el logotipo

Quien instala debe (MUST) poder poner, cambiar y quitar el color y el logotipo de la universidad sin parar el servicio más que lo que tarda en arrancar. Lo que no
se puede usar se debe (MUST) rechazar diciendo por qué, y lo que había debe (MUST) seguir igual.

#### Scenario: Un logotipo

- **GIVEN** una instalación que está funcionando
- **WHEN** quien instala ejecuta `./kforms logo` con un fichero SVG o PNG
- **THEN** se ve en cuanto alguien abre una página, sin arrancar otra vez

#### Scenario: Un fichero que no vale

- **WHEN** el fichero es una fotografía en JPEG, pesa demasiado o no es una imagen
- **THEN** se dice por qué no vale y qué hacer
- **AND** el logotipo que había sigue puesto

#### Scenario: Quitarlo

- **WHEN** quien instala ejecuta `./kforms logo --none`
- **THEN** vuelve a verse el nombre escrito

#### Scenario: Un color mal escrito

- **WHEN** quien instala dice que el color es `granate`
- **THEN** se rechaza con un ejemplo de cómo se escribe, y no cambia nada

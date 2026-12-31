# editing

## MODIFIED Requirements

### Requirement: Crear un formulario

Quien puede crear formularios debe (MUST) poder crear uno en blanco con sólo un título, con una copia de otro que haya creado, o con la definición que hay en un
fichero. Nace como borrador y es suyo. En blanco tiene una página con un bloque sin preguntas. De una copia no se deben (MUST NOT) copiar las respuestas.
Nadie más debe (MUST NOT) poder crear uno, tampoco enviando la petición a mano.

#### Scenario: En blanco

- **GIVEN** una persona que puede crear formularios
- **WHEN** crea uno con el título «Solicitud de aulas»
- **THEN** llega al editor, con ese título y sin preguntas

#### Scenario: Con una copia

- **GIVEN** un formulario con dos páginas y respuestas
- **WHEN** quien lo creó crea otro con una copia de ese
- **THEN** llega al editor, con las dos páginas, otro título y otra dirección
- **AND** no tiene ninguna respuesta

#### Scenario: Con un fichero

- **GIVEN** la definición de un formulario, descargada de otra instalación
- **WHEN** alguien crea uno con ese fichero
- **THEN** llega al editor, con las mismas páginas y preguntas

#### Scenario: Con un fichero que no vale

- **WHEN** alguien elige un fichero que no es la definición de un formulario
- **THEN** se dice qué está mal, y no se crea nada

#### Scenario: Alguien que no puede

- **GIVEN** una persona que no está en el grupo que crea formularios
- **WHEN** abre la página para crear uno
- **THEN** se le dice que no puede
- **AND** el servidor rechaza la petición

# Cambios

## MODIFIED Requirements

### Requirement: Qué tiene la copia de una plantilla

Se debe (MUST) copiar lo que está publicado, también si el formulario está cerrado. No se deben (MUST NOT) copiar las respuestas, las personas ni los ajustes, salvo que no lo responda nadie. Donde ponía quién es responsable y cómo contactar debe (MUST) quedar señalado que falta escribirlo.

#### Scenario: Hacerse una copia

- **GIVEN** el enlace de plantilla de un formulario de otra persona, con 40 respuestas
- **WHEN** alguien que puede crear formularios lo abre, le pone otro título y se hace su copia
- **THEN** llega al editor con las mismas páginas y preguntas, sin ninguna respuesta
- **AND** en el contacto pone «[tu correo]»
- **AND** lo que cambie en su copia no cambia el original

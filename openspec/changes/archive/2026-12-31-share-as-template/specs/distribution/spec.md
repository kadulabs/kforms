## ADDED Requirements

### Requirement: Compartirlo como plantilla

Quien creó un formulario publicado debe (MUST) poder crear un enlace para que otras personas se hagan una copia, y poder anularlo. Quien abre el enlace tiene que entrar con su cuenta, y entonces ve quién lo comparte y prueba el
formulario sin que nada se envíe. Un enlace anulado no debe (MUST NOT) volver a valer.

#### Scenario: Sin permiso para crear formularios

- **WHEN** abre el enlace alguien que no puede crear formularios
- **THEN** ve el formulario y lo puede probar
- **AND** lee que no puede hacerse una copia, y a quién pedir permiso

#### Scenario: Anular el enlace

- **GIVEN** un enlace de plantilla con el que ya se han hecho dos copias
- **WHEN** quien creó el formulario lo anula
- **THEN** quien lo abra lee que ya no vale
- **AND** las dos copias siguen igual
- **AND** si se crea otro enlace, el primero sigue sin valer

#### Scenario: En la papelera

- **WHEN** se elimina un formulario que tiene un enlace de plantilla
- **THEN** el enlace deja de valer, y vuelve a hacerlo si el formulario se recupera

### Requirement: Qué tiene la copia de una plantilla

Se debe (MUST) copiar lo que está publicado, también si el formulario está cerrado. No se deben (MUST NOT) copiar las respuestas, las personas ni los ajustes. Donde ponía quién es responsable y cómo contactar debe (MUST) quedar
señalado que falta escribirlo.

#### Scenario: Hacerse una copia

- **GIVEN** el enlace de plantilla de un formulario de otra persona, con 40 respuestas
- **WHEN** alguien que puede crear formularios lo abre, le pone otro título y se hace su copia
- **THEN** llega al editor con las mismas páginas y preguntas, sin ninguna respuesta
- **AND** en el contacto pone «[tu correo]»
- **AND** lo que cambie en su copia no cambia el original
